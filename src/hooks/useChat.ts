import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import {
	createAudioPlayer,
	getRecordingPermissionsAsync,
	RecordingPresets,
	requestRecordingPermissionsAsync,
	setAudioModeAsync,
	useAudioRecorder,
} from "expo-audio";

import type {
	ChatUiMessage,
	CostHistoryItem,
	TransactionSuggestion,
} from "@domain/chat";
import { chatService } from "@services/chat.service";
import { chatMessagesStore } from "@store/chatMessagesStore";
import {
	formatApiClockTime,
	parseApiDateTime,
} from "@utils/parseApiDateTime";

const AUDIO_MIME_TYPE = "audio/mp4";
/** Página inicial ao abrir o chat. Refresh carrega page+1, page+2… */
const INITIAL_HISTORY_PAGE = 0;
export const MAX_RECORDING_DURATION_MS = 10_000;
const RECORDING_TICK_MS = 100;
const NOTIFICATION_DURATION_MS = 4_000;
const SEND_ERROR_NOTIFICATION_MESSAGE =
	"Erro ao enviar mensagem. Tente novamente.";

export type ChatNotification = {
	id: number;
	message: string;
};

export type PendingChatAudio = {
	uri: string;
	durationMillis: number;
	durationLabel: string;
};

function formatClockTime(date = new Date()): string {
	const hours = date.getHours().toString().padStart(2, "0");
	const minutes = date.getMinutes().toString().padStart(2, "0");
	return `${hours}:${minutes}`;
}

function formatClockTimeFromIso(value?: string): string | undefined {
	return formatApiClockTime(value) ?? undefined;
}

function formatDurationLabel(durationMillis: number): string {
	const totalSeconds = Math.max(0, Math.round(durationMillis / 1000));
	const minutes = Math.floor(totalSeconds / 60)
		.toString()
		.padStart(2, "0");
	const seconds = (totalSeconds % 60).toString().padStart(2, "0");
	return `${minutes}:${seconds}`;
}

function createMessageId(): string {
	return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function historyItemSortTime(item: CostHistoryItem): number {
	const date = parseApiDateTime(item.date);
	return date?.getTime() ?? 0;
}

function isRedundantSuccessMessage(message?: string): boolean {
	const normalized = message?.trim().toLowerCase() ?? "";
	if (!normalized) {
		return true;
	}

	return normalized.includes("processad") && normalized.includes("sucesso");
}

/** Converte itens do histórico em bolhas (usuário + card de gasto), ordem cronológica. */
function mapHistoryItemsToMessages(items: CostHistoryItem[]): ChatUiMessage[] {
	const sorted = [...items].sort(
		(left, right) => historyItemSortTime(left) - historyItemSortTime(right),
	);

	const messages: ChatUiMessage[] = [];

	for (const item of sorted) {
		const baseId = item.id ?? createMessageId();
		const time = formatClockTimeFromIso(item.date);
		const userText = item.message?.trim();

		if (userText && !isRedundantSuccessMessage(userText)) {
			messages.push({
				id: `history-user-${baseId}`,
				role: "user",
				type: "text",
				text: userText,
				time,
				status: "sent",
			});
		}

		messages.push({
			id: `history-cost-${baseId}`,
			role: "assistant",
			type: "cost",
			cost: {
				id: item.id,
				name: item.name,
				description: item.description,
				price: item.price,
				category: item.category,
				date: item.date,
			},
		});
	}

	return messages;
}

function appendCostResponse(
	appendMessage: (message: ChatUiMessage) => void,
	result: Awaited<ReturnType<typeof chatService.createCost>>,
) {
	if (result.cost) {
		appendMessage({
			id: createMessageId(),
			role: "assistant",
			type: "cost",
			cost: result.cost,
			animateEntrance: true,
		});
		return;
	}

	if (isRedundantSuccessMessage(result.message)) {
		return;
	}

	appendMessage({
		id: createMessageId(),
		role: "assistant",
		type: "text",
		text: result.message,
		animateEntrance: true,
	});
}

export function useChat() {
	const recorder = useAudioRecorder({
		...RecordingPresets.HIGH_QUALITY,
		directory: "document",
	});

	const messages = chatMessagesStore((state) => state.messages);
	const setMessages = chatMessagesStore((state) => state.setMessages);
	const appendMessage = chatMessagesStore((state) => state.appendMessage);
	const setHistoryLoaded = chatMessagesStore((state) => state.setHistoryLoaded);

	const [draft, setDraft] = useState("");
	const [suggestions, setSuggestions] = useState<TransactionSuggestion[]>([]);
	const [pendingAudio, setPendingAudio] = useState<PendingChatAudio | null>(
		null,
	);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isSubmittingAudio, setIsSubmittingAudio] = useState(false);
	const [isLoadingHistory, setIsLoadingHistory] = useState(() => {
		return chatMessagesStore.getState().messages.length === 0;
	});
	const [isRefreshingHistory, setIsRefreshingHistory] = useState(false);
	const [hasMoreHistory, setHasMoreHistory] = useState(true);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);
	const [notification, setNotification] = useState<ChatNotification | null>(null);
	const [isRecordingUi, setIsRecordingUi] = useState(false);
	const [recordingDurationMs, setRecordingDurationMs] = useState(0);
	const [maxDurationReached, setMaxDurationReached] = useState(false);

	const loadedPageRef = useRef(-1);
	const hasMoreRef = useRef(true);
	const isRefreshingRef = useRef(false);
	const micPermissionGrantedRef = useRef(false);
	const isMountedRef = useRef(true);
	const suggestionsRequestIdRef = useRef(0);
	const historyRequestIdRef = useRef(0);
	const inFlightHistoryRef = useRef<Promise<void> | null>(null);
	const notificationIdRef = useRef(0);
	const notificationTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
		null,
	);
	const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
	const recordingStartedAtRef = useRef(0);
	const isStoppingRecordingRef = useRef(false);
	const stopAndSendAfterStartRef = useRef(false);
	const recordBeepPlayerRef = useRef<ReturnType<typeof createAudioPlayer> | null>(
		null,
	);
	const recordStopBeepPlayerRef = useRef<ReturnType<
		typeof createAudioPlayer
	> | null>(null);

	useEffect(() => {
		isMountedRef.current = true;
		return () => {
			isMountedRef.current = false;
			if (notificationTimeoutRef.current) {
				clearTimeout(notificationTimeoutRef.current);
				notificationTimeoutRef.current = null;
			}
			if (recordingTimerRef.current) {
				clearInterval(recordingTimerRef.current);
				recordingTimerRef.current = null;
			}
		};
	}, []);

	const dismissNotification = useCallback(() => {
		if (notificationTimeoutRef.current) {
			clearTimeout(notificationTimeoutRef.current);
			notificationTimeoutRef.current = null;
		}
		setNotification(null);
	}, []);

	const showNotification = useCallback((message: string) => {
		if (notificationTimeoutRef.current) {
			clearTimeout(notificationTimeoutRef.current);
			notificationTimeoutRef.current = null;
		}

		const id = ++notificationIdRef.current;
		setNotification({ id, message });
		notificationTimeoutRef.current = setTimeout(() => {
			notificationTimeoutRef.current = null;
			setNotification((current) => (current?.id === id ? null : current));
		}, NOTIFICATION_DURATION_MS);
	}, []);

	const reloadHistory = useCallback(async () => {
		if (inFlightHistoryRef.current) {
			return inFlightHistoryRef.current;
		}

		const requestId = ++historyRequestIdRef.current;
		const hasExistingMessages = chatMessagesStore.getState().messages.length > 0;

		if (!hasExistingMessages) {
			setIsLoadingHistory(true);
		}
		setErrorMessage(null);
		loadedPageRef.current = -1;
		hasMoreRef.current = true;
		setHasMoreHistory(true);

		const run = (async () => {
			try {
				const result = await chatService.getCostHistory(INITIAL_HISTORY_PAGE);
				const mapped = mapHistoryItemsToMessages(result.items);

				if (
					!isMountedRef.current ||
					requestId !== historyRequestIdRef.current
				) {
					return;
				}

				loadedPageRef.current = INITIAL_HISTORY_PAGE;
				hasMoreRef.current = result.hasMore && result.items.length > 0;
				setHasMoreHistory(hasMoreRef.current);
				setHistoryLoaded(true);
				setMessages((current) => {
					const sending = current.filter((item) => item.status === "sending");
					return sending.length > 0 ? [...mapped, ...sending] : mapped;
				});
			} catch (error) {
				if (
					!isMountedRef.current ||
					requestId !== historyRequestIdRef.current
				) {
					return;
				}

				if (!hasExistingMessages) {
					const message =
						error instanceof Error
							? error.message
							: "Não foi possível carregar o histórico.";
					setErrorMessage(message);
					hasMoreRef.current = false;
					setHasMoreHistory(false);
				}
			} finally {
				inFlightHistoryRef.current = null;
				if (isMountedRef.current) {
					setIsLoadingHistory(false);
				}
			}
		})();

		inFlightHistoryRef.current = run;
		return run;
	}, [setHistoryLoaded, setMessages]);

	const refreshSuggestions = useCallback(async () => {
		const requestId = ++suggestionsRequestIdRef.current;

		try {
			const result = await chatService.listTransactionSuggestions();
			if (
				isMountedRef.current &&
				requestId === suggestionsRequestIdRef.current
			) {
				setSuggestions(result);
			}
		} catch {
			// Mantém sugestões atuais (ou lista vazia no carregamento inicial).
		}
	}, []);

	/** Pull-to-refresh no topo: busca a próxima page e prependa no histórico. */
	const refreshHistory = useCallback(async () => {
		if (
			isRefreshingRef.current ||
			isLoadingHistory ||
			!hasMoreRef.current
		) {
			return;
		}

		const nextPage = loadedPageRef.current + 1;
		isRefreshingRef.current = true;
		setIsRefreshingHistory(true);
		setErrorMessage(null);

		try {
			const result = await chatService.getCostHistory(nextPage);
			const mapped = mapHistoryItemsToMessages(result.items);

			loadedPageRef.current = nextPage;
			hasMoreRef.current = result.hasMore && result.items.length > 0;
			setHasMoreHistory(hasMoreRef.current);

			if (mapped.length === 0) {
				return;
			}

			setMessages((current) => {
				const existingIds = new Set(current.map((item) => item.id));
				const unique = mapped.filter((item) => !existingIds.has(item.id));
				return [...unique, ...current];
			});
		} catch (error) {
			const message =
				error instanceof Error
					? error.message
					: "Não foi possível carregar mais mensagens.";
			setErrorMessage(message);
		} finally {
			isRefreshingRef.current = false;
			setIsRefreshingHistory(false);
		}
	}, [isLoadingHistory, setMessages]);

	const ensureMicrophonePermission = useCallback(async (): Promise<boolean> => {
		if (micPermissionGrantedRef.current) {
			return true;
		}

		const current = await getRecordingPermissionsAsync();
		if (current.granted) {
			micPermissionGrantedRef.current = true;
			return true;
		}

		const requested = await requestRecordingPermissionsAsync();
		if (!requested.granted) {
			Alert.alert(
				"Microfone",
				"Permita o acesso ao microfone para enviar gastos por áudio.",
			);
			return false;
		}

		micPermissionGrantedRef.current = true;
		return true;
	}, []);

	const playRecordStartBeep = useCallback(() => {
		try {
			const existing = recordBeepPlayerRef.current;
			if (existing) {
				existing.seekTo(0);
				existing.play();
				return;
			}

			const player = createAudioPlayer(
				// eslint-disable-next-line @typescript-eslint/no-require-imports
				require("../../assets/record-start.wav"),
			);
			recordBeepPlayerRef.current = player;
			player.play();
		} catch {
			// Som opcional — não bloqueia a gravação.
		}
	}, []);

	const playRecordStopBeep = useCallback(() => {
		try {
			const existing = recordStopBeepPlayerRef.current;
			if (existing) {
				existing.seekTo(0);
				existing.play();
				return;
			}

			const player = createAudioPlayer(
				// eslint-disable-next-line @typescript-eslint/no-require-imports
				require("../../assets/record-stop.wav"),
			);
			recordStopBeepPlayerRef.current = player;
			player.play();
		} catch {
			// Som opcional — não bloqueia a gravação.
		}
	}, []);

	const clearRecordingTimer = useCallback(() => {
		if (recordingTimerRef.current) {
			clearInterval(recordingTimerRef.current);
			recordingTimerRef.current = null;
		}
		recordingStartedAtRef.current = 0;
		setRecordingDurationMs(0);
	}, []);

	const startRecordingTimer = useCallback(
		(onMaxReached: () => void) => {
			if (recordingTimerRef.current) {
				clearInterval(recordingTimerRef.current);
				recordingTimerRef.current = null;
			}

			recordingStartedAtRef.current = Date.now();
			setRecordingDurationMs(0);

			recordingTimerRef.current = setInterval(() => {
				const recorderDuration = recorder.getStatus().durationMillis ?? 0;
				const wallDuration = Date.now() - recordingStartedAtRef.current;
				const elapsed = Math.min(
					MAX_RECORDING_DURATION_MS,
					Math.max(recorderDuration, wallDuration),
				);
				setRecordingDurationMs(elapsed);

				if (elapsed >= MAX_RECORDING_DURATION_MS) {
					if (recordingTimerRef.current) {
						clearInterval(recordingTimerRef.current);
						recordingTimerRef.current = null;
					}
					onMaxReached();
				}
			}, RECORDING_TICK_MS);
		},
		[recorder],
	);

	useEffect(() => {
		void ensureMicrophonePermission();
		void setAudioModeAsync({
			allowsRecording: true,
			playsInSilentMode: true,
		}).catch(() => undefined);

		return () => {
			const player = recordBeepPlayerRef.current;
			recordBeepPlayerRef.current = null;
			const stopPlayer = recordStopBeepPlayerRef.current;
			recordStopBeepPlayerRef.current = null;
			try {
				player?.remove();
			} catch {
				// ignore
			}
			try {
				stopPlayer?.remove();
			} catch {
				// ignore
			}
		};
	}, [ensureMicrophonePermission]);

	const sendTextMessage = useCallback(async () => {
		const text = draft.trim();
		if (
			!text ||
			isSubmitting ||
			isRecordingSessionRef.current ||
			recorder.isRecording ||
			pendingAudio
		) {
			return;
		}

		const userMessageId = createMessageId();
		setDraft("");
		setErrorMessage(null);
		setIsSubmitting(true);

		appendMessage({
			id: userMessageId,
			role: "user",
			type: "text",
			text,
			time: formatClockTime(),
			status: "sending",
		});

		try {
			const result = await chatService.createCost({ message: text });

			setMessages((current) =>
				current.map((message) =>
					message.id === userMessageId
						? { ...message, status: "sent" }
						: message,
				),
			);

			appendCostResponse(appendMessage, result);
			void refreshSuggestions();
		} catch {
			setMessages((current) =>
				current.filter((item) => item.id !== userMessageId),
			);
			setPendingAudio(null);
			setMaxDurationReached(false);
			setErrorMessage(SEND_ERROR_NOTIFICATION_MESSAGE);
			showNotification(SEND_ERROR_NOTIFICATION_MESSAGE);
		} finally {
			setIsSubmitting(false);
		}
	}, [
		appendMessage,
		draft,
		isSubmitting,
		pendingAudio,
		recorder,
		refreshSuggestions,
		setMessages,
		showNotification,
	]);

	const isRecordingSessionRef = useRef(false);
	const stopAfterStartRef = useRef(false);
	const cancelAfterStartRef = useRef(false);
	const stopRecordingRef = useRef<
		(options?: { reachedMaxDuration?: boolean }) => Promise<void>
	>(async () => {});

	const submitAudio = useCallback(
		async (audio: PendingChatAudio) => {
			if (isSubmitting) {
				return;
			}

			const { uri, durationMillis, durationLabel } = audio;
			setIsSubmitting(true);
			setIsSubmittingAudio(true);
			setErrorMessage(null);
			setMaxDurationReached(false);

			const userMessageId = createMessageId();

			try {
				appendMessage({
					id: userMessageId,
					role: "user",
					type: "audio",
					audioUri: uri,
					durationMillis,
					durationLabel,
					currentTimeLabel: "0:00",
					audioProgress: 0,
					time: formatClockTime(),
					status: "sending",
				});

				const result = await chatService.createCost({
					audio: {
						uri,
						name: `${userMessageId}.m4a`,
						mimeType: AUDIO_MIME_TYPE,
						durationMillis,
					},
				});

				setMessages((current) =>
					current.map((message) =>
						message.id === userMessageId
							? { ...message, status: "sent", audioUri: uri }
							: message,
					),
				);

				appendCostResponse(appendMessage, result);
				setPendingAudio(null);
				void refreshSuggestions();
			} catch {
				setMessages((current) =>
					current.filter((item) => item.id !== userMessageId),
				);
				setPendingAudio(null);
				setMaxDurationReached(false);
				setErrorMessage(SEND_ERROR_NOTIFICATION_MESSAGE);
				showNotification(SEND_ERROR_NOTIFICATION_MESSAGE);
			} finally {
				setIsSubmitting(false);
				setIsSubmittingAudio(false);
			}
		},
		[
			appendMessage,
			isSubmitting,
			refreshSuggestions,
			setMessages,
			showNotification,
		],
	);

	const startRecording = useCallback(async () => {
		if (
			isSubmitting ||
			isRecordingSessionRef.current ||
			recorder.isRecording ||
			isRecordingUi ||
			pendingAudio
		) {
			return;
		}

		stopAfterStartRef.current = false;
		stopAndSendAfterStartRef.current = false;
		cancelAfterStartRef.current = false;
		isStoppingRecordingRef.current = false;
		setMaxDurationReached(false);
		setIsRecordingUi(true);
		setErrorMessage(null);
		playRecordStartBeep();

		const granted = await ensureMicrophonePermission();
		if (!granted) {
			setIsRecordingUi(false);
			return;
		}

		try {
			await setAudioModeAsync({
				allowsRecording: true,
				playsInSilentMode: true,
			});
			await recorder.prepareToRecordAsync();
			recorder.record();
			isRecordingSessionRef.current = true;
			startRecordingTimer(() => {
				void stopRecordingRef.current({ reachedMaxDuration: true });
			});

			if (cancelAfterStartRef.current) {
				cancelAfterStartRef.current = false;
				stopAfterStartRef.current = false;
				stopAndSendAfterStartRef.current = false;
				clearRecordingTimer();
				try {
					await recorder.stop();
				} catch {
					// ignore
				} finally {
					isRecordingSessionRef.current = false;
					setIsRecordingUi(false);
					setPendingAudio(null);
					setMaxDurationReached(false);
					await setAudioModeAsync({
						allowsRecording: false,
						playsInSilentMode: true,
					}).catch(() => undefined);
				}
				return;
			}

			if (stopAndSendAfterStartRef.current) {
				stopAndSendAfterStartRef.current = false;
				stopAfterStartRef.current = false;
				clearRecordingTimer();
				let capturedAudio: PendingChatAudio | null = null;
				try {
					await recorder.stop();
					const uri = recorder.uri;
					if (uri) {
						capturedAudio = {
							uri,
							durationMillis: 0,
							durationLabel: formatDurationLabel(0),
						};
					}
					playRecordStopBeep();
				} catch {
					setErrorMessage("Não foi possível finalizar a gravação.");
				} finally {
					isRecordingSessionRef.current = false;
					setIsRecordingUi(false);
					await setAudioModeAsync({
						allowsRecording: false,
						playsInSilentMode: true,
					}).catch(() => undefined);
				}
				if (capturedAudio) {
					await submitAudio(capturedAudio);
				}
				return;
			}

			if (stopAfterStartRef.current) {
				stopAfterStartRef.current = false;
				clearRecordingTimer();
				try {
					await recorder.stop();
					const uri = recorder.uri;
					if (uri) {
						setPendingAudio({
							uri,
							durationMillis: 0,
							durationLabel: formatDurationLabel(0),
						});
					}
					playRecordStopBeep();
				} catch {
					setErrorMessage("Não foi possível finalizar a gravação.");
				} finally {
					isRecordingSessionRef.current = false;
					setIsRecordingUi(false);
					await setAudioModeAsync({
						allowsRecording: false,
						playsInSilentMode: true,
					}).catch(() => undefined);
				}
			}
		} catch {
			clearRecordingTimer();
			isRecordingSessionRef.current = false;
			setIsRecordingUi(false);
			setErrorMessage("Não foi possível iniciar a gravação.");
			Alert.alert("Áudio", "Não foi possível iniciar a gravação.");
		}
	}, [
		clearRecordingTimer,
		ensureMicrophonePermission,
		isRecordingUi,
		isSubmitting,
		pendingAudio,
		playRecordStartBeep,
		playRecordStopBeep,
		recorder,
		startRecordingTimer,
		submitAudio,
	]);

	const stopRecording = useCallback(
		async (options?: { reachedMaxDuration?: boolean }) => {
			if (isSubmitting || isStoppingRecordingRef.current) {
				return;
			}

			if (!isRecordingSessionRef.current && !recorder.isRecording) {
				stopAfterStartRef.current = true;
				clearRecordingTimer();
				setIsRecordingUi(false);
				return;
			}

			isStoppingRecordingRef.current = true;
			clearRecordingTimer();
			setErrorMessage(null);

			const rawDuration = recorder.getStatus().durationMillis ?? 0;
			const durationMillis = options?.reachedMaxDuration
				? MAX_RECORDING_DURATION_MS
				: Math.min(MAX_RECORDING_DURATION_MS, rawDuration);

			try {
				await recorder.stop();
				isRecordingSessionRef.current = false;
				const uri = recorder.uri;

				if (!uri) {
					throw new Error("Arquivo de áudio não encontrado.");
				}

				await setAudioModeAsync({
					allowsRecording: false,
					playsInSilentMode: true,
				}).catch(() => undefined);
				playRecordStopBeep();

				setPendingAudio({
					uri,
					durationMillis,
					durationLabel: formatDurationLabel(durationMillis),
				});
				setMaxDurationReached(Boolean(options?.reachedMaxDuration));
			} catch {
				isRecordingSessionRef.current = false;
				setMaxDurationReached(false);
				setErrorMessage("Não foi possível finalizar a gravação.");
				Alert.alert("Áudio", "Não foi possível finalizar a gravação.");
			} finally {
				isStoppingRecordingRef.current = false;
				setIsRecordingUi(false);
				await setAudioModeAsync({
					allowsRecording: false,
					playsInSilentMode: true,
				}).catch(() => undefined);
			}
		},
		[clearRecordingTimer, isSubmitting, playRecordStopBeep, recorder],
	);

	stopRecordingRef.current = stopRecording;

	const stopAndSendRecording = useCallback(async () => {
		if (isSubmitting || isStoppingRecordingRef.current) {
			return;
		}

		if (!isRecordingSessionRef.current && !recorder.isRecording) {
			stopAndSendAfterStartRef.current = true;
			clearRecordingTimer();
			setIsRecordingUi(false);
			return;
		}

		isStoppingRecordingRef.current = true;
		clearRecordingTimer();
		setErrorMessage(null);

		const durationMillis = Math.min(
			MAX_RECORDING_DURATION_MS,
			recorder.getStatus().durationMillis ?? 0,
		);
		let capturedAudio: PendingChatAudio | null = null;

		try {
			await recorder.stop();
			isRecordingSessionRef.current = false;
			const uri = recorder.uri;

			if (!uri) {
				throw new Error("Arquivo de áudio não encontrado.");
			}

			await setAudioModeAsync({
				allowsRecording: false,
				playsInSilentMode: true,
			}).catch(() => undefined);
			playRecordStopBeep();

			capturedAudio = {
				uri,
				durationMillis,
				durationLabel: formatDurationLabel(durationMillis),
			};
		} catch {
			isRecordingSessionRef.current = false;
			setErrorMessage("Não foi possível finalizar a gravação.");
			Alert.alert("Áudio", "Não foi possível finalizar a gravação.");
		} finally {
			isStoppingRecordingRef.current = false;
			setIsRecordingUi(false);
			await setAudioModeAsync({
				allowsRecording: false,
				playsInSilentMode: true,
			}).catch(() => undefined);
		}

		if (capturedAudio) {
			await submitAudio(capturedAudio);
		}
	}, [
		clearRecordingTimer,
		isSubmitting,
		playRecordStopBeep,
		recorder,
		submitAudio,
	]);

	const discardPendingAudio = useCallback(() => {
		setPendingAudio(null);
		setMaxDurationReached(false);
		setErrorMessage(null);
	}, []);

	const cancelRecording = useCallback(
		async (options?: { silent?: boolean }) => {
			clearRecordingTimer();
			setMaxDurationReached(false);

			const wasRecording =
				isRecordingSessionRef.current || recorder.isRecording || isRecordingUi;

			if (!isRecordingSessionRef.current && !recorder.isRecording) {
				if (isRecordingUi) {
					cancelAfterStartRef.current = true;
				}
				setIsRecordingUi(false);
				setPendingAudio(null);
				return;
			}

			try {
				await recorder.stop();
			} catch {
				// descarta mesmo se stop falhar
			} finally {
				isRecordingSessionRef.current = false;
				isStoppingRecordingRef.current = false;
				stopAfterStartRef.current = false;
				stopAndSendAfterStartRef.current = false;
				cancelAfterStartRef.current = false;
				setIsRecordingUi(false);
				setPendingAudio(null);
				setErrorMessage(null);
				await setAudioModeAsync({
					allowsRecording: false,
					playsInSilentMode: true,
				}).catch(() => undefined);
				if (wasRecording && !options?.silent) {
					playRecordStopBeep();
				}
			}
		},
		[clearRecordingTimer, isRecordingUi, playRecordStopBeep, recorder],
	);

	const sendPendingAudio = useCallback(async () => {
		if (
			!pendingAudio ||
			isSubmitting ||
			isRecordingSessionRef.current ||
			recorder.isRecording
		) {
			return;
		}

		await submitAudio(pendingAudio);
	}, [isSubmitting, pendingAudio, recorder, submitAudio]);

	const toggleRecording = useCallback(async () => {
		if (isRecordingSessionRef.current || recorder.isRecording) {
			await stopRecording();
			return;
		}

		await startRecording();
	}, [recorder, startRecording, stopRecording]);

	return {
		draft,
		setDraft,
		suggestions,
		messages,
		pendingAudio,
		isSubmitting,
		isSubmittingAudio,
		isLoadingHistory,
		isRefreshingHistory,
		hasMoreHistory,
		isRecording: isRecordingUi,
		recordingDurationMs,
		maxDurationReached,
		errorMessage,
		notification,
		dismissNotification,
		sendTextMessage,
		startRecording,
		stopRecording,
		stopAndSendRecording,
		cancelRecording,
		toggleRecording,
		discardPendingAudio,
		sendPendingAudio,
		reloadHistory,
		refreshHistory,
		refreshSuggestions,
	};
}
