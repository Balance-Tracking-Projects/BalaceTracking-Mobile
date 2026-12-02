import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import {
	createAudioPlayer,
	getRecordingPermissionsAsync,
	RecordingPresets,
	requestRecordingPermissionsAsync,
	setAudioModeAsync,
	useAudioRecorder,
	useAudioRecorderState,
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
	const recorderState = useAudioRecorderState(recorder);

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
	const [isLoadingHistory, setIsLoadingHistory] = useState(() => {
		return chatMessagesStore.getState().messages.length === 0;
	});
	const [isRefreshingHistory, setIsRefreshingHistory] = useState(false);
	const [hasMoreHistory, setHasMoreHistory] = useState(true);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);
	const [isRecordingUi, setIsRecordingUi] = useState(false);

	const loadedPageRef = useRef(-1);
	const hasMoreRef = useRef(true);
	const isRefreshingRef = useRef(false);
	const micPermissionGrantedRef = useRef(false);
	const isMountedRef = useRef(true);
	const suggestionsRequestIdRef = useRef(0);
	const recordBeepPlayerRef = useRef<ReturnType<typeof createAudioPlayer> | null>(
		null,
	);

	useEffect(() => {
		isMountedRef.current = true;
		return () => {
			isMountedRef.current = false;
		};
	}, []);

	const loadInitialHistory = useCallback(async () => {
		const { messages: storedMessages } = chatMessagesStore.getState();
		if (storedMessages.length > 0) {
			setIsLoadingHistory(false);
			loadedPageRef.current = INITIAL_HISTORY_PAGE;
			return;
		}

		setIsLoadingHistory(true);
		setErrorMessage(null);
		loadedPageRef.current = -1;
		hasMoreRef.current = true;
		setHasMoreHistory(true);

		try {
			const result = await chatService.getCostHistory(INITIAL_HISTORY_PAGE);
			const mapped = mapHistoryItemsToMessages(result.items);

			loadedPageRef.current = INITIAL_HISTORY_PAGE;
			hasMoreRef.current = result.hasMore && result.items.length > 0;
			setHasMoreHistory(hasMoreRef.current);
			setMessages(mapped);
			setHistoryLoaded(true);
		} catch (error) {
			const message =
				error instanceof Error
					? error.message
					: "Não foi possível carregar o histórico.";
			setErrorMessage(message);
			hasMoreRef.current = false;
			setHasMoreHistory(false);
		} finally {
			setIsLoadingHistory(false);
		}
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

	useEffect(() => {
		void loadInitialHistory();
	}, [loadInitialHistory]);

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

	useEffect(() => {
		void ensureMicrophonePermission();
		void setAudioModeAsync({
			allowsRecording: true,
			playsInSilentMode: true,
		}).catch(() => undefined);

		return () => {
			const player = recordBeepPlayerRef.current;
			recordBeepPlayerRef.current = null;
			try {
				player?.remove();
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
			recorderState.isRecording ||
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
		} catch (error) {
			const message =
				error instanceof Error
					? error.message
					: "Não foi possível enviar a mensagem.";
			setErrorMessage(message);
			setMessages((current) =>
				current.map((item) =>
					item.id === userMessageId ? { ...item, status: "error" } : item,
				),
			);
			appendMessage({
				id: createMessageId(),
				role: "assistant",
				type: "text",
				text: message,
			});
		} finally {
			setIsSubmitting(false);
		}
	}, [
		appendMessage,
		draft,
		isSubmitting,
		pendingAudio,
		recorderState.isRecording,
		refreshSuggestions,
		setMessages,
	]);

	const isRecordingSessionRef = useRef(false);
	const stopAfterStartRef = useRef(false);
	const cancelAfterStartRef = useRef(false);

	const startRecording = useCallback(async () => {
		if (
			isSubmitting ||
			isRecordingSessionRef.current ||
			recorderState.isRecording ||
			isRecordingUi ||
			pendingAudio
		) {
			return;
		}

		stopAfterStartRef.current = false;
		cancelAfterStartRef.current = false;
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

			if (cancelAfterStartRef.current) {
				cancelAfterStartRef.current = false;
				stopAfterStartRef.current = false;
				try {
					await recorder.stop();
				} catch {
					// ignore
				} finally {
					isRecordingSessionRef.current = false;
					setIsRecordingUi(false);
					setPendingAudio(null);
					await setAudioModeAsync({
						allowsRecording: false,
						playsInSilentMode: true,
					}).catch(() => undefined);
				}
				return;
			}

			if (stopAfterStartRef.current) {
				stopAfterStartRef.current = false;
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
			isRecordingSessionRef.current = false;
			setIsRecordingUi(false);
			setErrorMessage("Não foi possível iniciar a gravação.");
			Alert.alert("Áudio", "Não foi possível iniciar a gravação.");
		}
	}, [
		ensureMicrophonePermission,
		isRecordingUi,
		isSubmitting,
		pendingAudio,
		playRecordStartBeep,
		recorder,
		recorderState.isRecording,
	]);

	const stopRecording = useCallback(async () => {
		if (isSubmitting) {
			return;
		}

		if (!isRecordingSessionRef.current && !recorderState.isRecording) {
			stopAfterStartRef.current = true;
			setIsRecordingUi(false);
			return;
		}

		setErrorMessage(null);

		const durationMillis = recorderState.durationMillis;

		try {
			await recorder.stop();
			isRecordingSessionRef.current = false;
			const uri = recorder.uri;

			if (!uri) {
				throw new Error("Arquivo de áudio não encontrado.");
			}

			setPendingAudio({
				uri,
				durationMillis,
				durationLabel: formatDurationLabel(durationMillis),
			});
		} catch {
			isRecordingSessionRef.current = false;
			setErrorMessage("Não foi possível finalizar a gravação.");
			Alert.alert("Áudio", "Não foi possível finalizar a gravação.");
		} finally {
			setIsRecordingUi(false);
			await setAudioModeAsync({
				allowsRecording: false,
				playsInSilentMode: true,
			}).catch(() => undefined);
		}
	}, [isSubmitting, recorder, recorderState.durationMillis, recorderState.isRecording]);

	const discardPendingAudio = useCallback(() => {
		setPendingAudio(null);
		setErrorMessage(null);
	}, []);

	const cancelRecording = useCallback(async () => {
		if (!isRecordingSessionRef.current && !recorderState.isRecording) {
			cancelAfterStartRef.current = true;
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
			stopAfterStartRef.current = false;
			cancelAfterStartRef.current = false;
			setIsRecordingUi(false);
			setPendingAudio(null);
			setErrorMessage(null);
			await setAudioModeAsync({
				allowsRecording: false,
				playsInSilentMode: true,
			}).catch(() => undefined);
		}
	}, [recorder, recorderState.isRecording]);

	const sendPendingAudio = useCallback(async () => {
		if (!pendingAudio || isSubmitting || recorderState.isRecording) {
			return;
		}

		const { uri, durationMillis, durationLabel } = pendingAudio;
		setIsSubmitting(true);
		setErrorMessage(null);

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
		} catch (error) {
			const message =
				error instanceof Error
					? error.message
					: "Não foi possível enviar o áudio.";
			setErrorMessage(message);
			setMessages((current) =>
				current.map((item) =>
					item.id === userMessageId ? { ...item, status: "error" } : item,
				),
			);
			appendMessage({
				id: createMessageId(),
				role: "assistant",
				type: "text",
				text: message,
			});
		} finally {
			setIsSubmitting(false);
		}
	}, [
		appendMessage,
		isSubmitting,
		pendingAudio,
		recorderState.isRecording,
		refreshSuggestions,
		setMessages,
	]);

	const toggleRecording = useCallback(async () => {
		if (recorderState.isRecording) {
			await stopRecording();
			return;
		}

		await startRecording();
	}, [recorderState.isRecording, startRecording, stopRecording]);

	return {
		draft,
		setDraft,
		suggestions,
		messages,
		pendingAudio,
		isSubmitting,
		isLoadingHistory,
		isRefreshingHistory,
		hasMoreHistory,
		isRecording: isRecordingUi || recorderState.isRecording,
		recordingDurationMillis: recorderState.durationMillis,
		errorMessage,
		sendTextMessage,
		startRecording,
		stopRecording,
		cancelRecording,
		toggleRecording,
		discardPendingAudio,
		sendPendingAudio,
		refreshHistory,
		refreshSuggestions,
	};
}
