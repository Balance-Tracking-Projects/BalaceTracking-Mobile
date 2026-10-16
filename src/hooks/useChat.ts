import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import {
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

const AUDIO_MIME_TYPE = "audio/mp4";
/** Página inicial ao abrir o chat. Refresh carrega page+1, page+2… */
const INITIAL_HISTORY_PAGE = 0;

function formatClockTime(date = new Date()): string {
	const hours = date.getHours().toString().padStart(2, "0");
	const minutes = date.getMinutes().toString().padStart(2, "0");
	return `${hours}:${minutes}`;
}

function formatClockTimeFromIso(value?: string): string | undefined {
	if (!value) {
		return undefined;
	}

	const date = new Date(value);
	if (Number.isNaN(date.getTime())) {
		return undefined;
	}

	return formatClockTime(date);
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
	if (!item.date) {
		return 0;
	}

	const time = new Date(item.date).getTime();
	return Number.isNaN(time) ? 0 : time;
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

		if (userText) {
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
			text: result.message || "Gasto processado com sucesso.",
			cost: result.cost,
		});
		return;
	}

	appendMessage({
		id: createMessageId(),
		role: "assistant",
		type: "text",
		text: result.message,
	});
}

export function useChat() {
	const recorder = useAudioRecorder({
		...RecordingPresets.HIGH_QUALITY,
		directory: "document",
	});
	const recorderState = useAudioRecorderState(recorder);

	const [draft, setDraft] = useState("");
	const [suggestions, setSuggestions] = useState<TransactionSuggestion[]>([]);
	const [messages, setMessages] = useState<ChatUiMessage[]>([]);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLoadingHistory, setIsLoadingHistory] = useState(true);
	const [isRefreshingHistory, setIsRefreshingHistory] = useState(false);
	const [hasMoreHistory, setHasMoreHistory] = useState(true);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);

	const loadedPageRef = useRef(-1);
	const hasMoreRef = useRef(true);
	const isRefreshingRef = useRef(false);

	const appendMessage = useCallback((message: ChatUiMessage) => {
		setMessages((current) => [...current, message]);
	}, []);

	const loadInitialHistory = useCallback(async () => {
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
	}, []);

	useEffect(() => {
		let active = true;

		void chatService
			.listTransactionSuggestions()
			.then((result) => {
				if (active) {
					setSuggestions(result);
				}
			})
			.catch(() => {
				if (active) {
					setSuggestions([]);
				}
			});

		return () => {
			active = false;
		};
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
	}, [isLoadingHistory]);

	useEffect(() => {
		void loadInitialHistory();
	}, [loadInitialHistory]);

	const ensureMicrophonePermission = useCallback(async (): Promise<boolean> => {
		const current = await getRecordingPermissionsAsync();
		if (current.granted) {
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

		return true;
	}, []);

	const sendTextMessage = useCallback(async () => {
		const text = draft.trim();
		if (!text || isSubmitting || recorderState.isRecording) {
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
		recorderState.isRecording,
	]);

	const startRecording = useCallback(async () => {
		if (isSubmitting || recorderState.isRecording) {
			return;
		}

		const granted = await ensureMicrophonePermission();
		if (!granted) {
			return;
		}

		try {
			setErrorMessage(null);
			await setAudioModeAsync({
				allowsRecording: true,
				playsInSilentMode: true,
			});
			await recorder.prepareToRecordAsync();
			recorder.record();
		} catch {
			setErrorMessage("Não foi possível iniciar a gravação.");
			Alert.alert("Áudio", "Não foi possível iniciar a gravação.");
		}
	}, [
		ensureMicrophonePermission,
		isSubmitting,
		recorder,
		recorderState.isRecording,
	]);

	const stopRecordingAndSend = useCallback(async () => {
		if (!recorderState.isRecording || isSubmitting) {
			return;
		}

		setIsSubmitting(true);
		setErrorMessage(null);

		const durationMillis = recorderState.durationMillis;
		const userMessageId = createMessageId();

		try {
			await recorder.stop();
			const uri = recorder.uri;

			if (!uri) {
				throw new Error("Arquivo de áudio não encontrado.");
			}

			appendMessage({
				id: userMessageId,
				role: "user",
				type: "audio",
				audioUri: uri,
				durationMillis,
				durationLabel: formatDurationLabel(durationMillis),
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
			await setAudioModeAsync({
				allowsRecording: false,
				playsInSilentMode: true,
			}).catch(() => undefined);
		}
	}, [
		appendMessage,
		isSubmitting,
		recorder,
		recorderState.durationMillis,
		recorderState.isRecording,
	]);

	const toggleRecording = useCallback(async () => {
		if (recorderState.isRecording) {
			await stopRecordingAndSend();
			return;
		}

		await startRecording();
	}, [recorderState.isRecording, startRecording, stopRecordingAndSend]);

	return {
		draft,
		setDraft,
		suggestions,
		messages,
		isSubmitting,
		isLoadingHistory,
		isRefreshingHistory,
		hasMoreHistory,
		isRecording: recorderState.isRecording,
		recordingDurationMillis: recorderState.durationMillis,
		errorMessage,
		sendTextMessage,
		toggleRecording,
		refreshHistory,
	};
}
