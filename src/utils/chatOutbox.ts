import AsyncStorage from "@react-native-async-storage/async-storage";

import type { ChatUiMessage, CreateCostResult } from "@domain/chat";
import { chatService } from "@services/chat.service";
import { chatMessagesStore } from "@store/chatMessagesStore";

const CHAT_OUTBOX_STORAGE_KEY_PREFIX = "@chat_failed_outbox";
const AUDIO_MIME_TYPE = "audio/mp4";
export const MIN_AUDIO_DURATION_MS = 1_000;

export function isValidAudioDuration(durationMillis?: number): boolean {
	return (
		typeof durationMillis === "number" &&
		Number.isFinite(durationMillis) &&
		durationMillis >= MIN_AUDIO_DURATION_MS
	);
}

function isValidOutboxItem(entry: unknown): entry is PendingFailedChatMessage {
	if (typeof entry !== "object" || entry === null) {
		return false;
	}

	const candidate = entry as PendingFailedChatMessage;
	if (
		typeof candidate.id !== "string" ||
		typeof candidate.messageDate !== "string"
	) {
		return false;
	}

	if (candidate.type === "text") {
		return Boolean(candidate.text?.trim());
	}

	if (candidate.type === "audio") {
		return (
			Boolean(candidate.audioUri) &&
			isValidAudioDuration(candidate.durationMillis)
		);
	}

	return false;
}

export type PendingFailedChatMessage = {
	id: string;
	type: "text" | "audio";
	text?: string;
	audioUri?: string;
	durationMillis?: number;
	durationLabel?: string;
	time?: string;
	messageDate: string;
	createdAt: number;
};

const inFlightOutboxIds = new Set<string>();
let inFlightFlushPromise: Promise<void> | null = null;

function buildOutboxStorageKey(userId?: string): string {
	const trimmed = userId?.trim();
	return trimmed
		? `${CHAT_OUTBOX_STORAGE_KEY_PREFIX}:${trimmed}`
		: CHAT_OUTBOX_STORAGE_KEY_PREFIX;
}

function createOutboxReplyId(): string {
	return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function isRedundantCostSuccessMessage(message?: string): boolean {
	const normalized = message?.trim().toLowerCase() ?? "";
	if (!normalized) {
		return true;
	}

	return normalized.includes("processad") && normalized.includes("sucesso");
}

export function appendCreateCostResult(
	appendMessage: (message: ChatUiMessage) => void,
	result: CreateCostResult,
): void {
	if (result.cost) {
		appendMessage({
			id: createOutboxReplyId(),
			role: "assistant",
			type: "cost",
			cost: result.cost,
			animateEntrance: true,
		});
		return;
	}

	if (isRedundantCostSuccessMessage(result.message)) {
		return;
	}

	appendMessage({
		id: createOutboxReplyId(),
		role: "assistant",
		type: "text",
		text: result.message,
		animateEntrance: true,
	});
}

export function isOutboxMessageInFlight(id: string): boolean {
	return inFlightOutboxIds.has(id);
}

export function markOutboxMessageInFlight(id: string, active: boolean): void {
	if (active) {
		inFlightOutboxIds.add(id);
	} else {
		inFlightOutboxIds.delete(id);
	}
}

export function toUiMessageFromOutbox(
	item: PendingFailedChatMessage,
): ChatUiMessage {
	const status: ChatUiMessage["status"] = inFlightOutboxIds.has(item.id)
		? "sending"
		: "error";

	if (item.type === "audio") {
		return {
			id: item.id,
			role: "user",
			type: "audio",
			audioUri: item.audioUri,
			durationMillis: item.durationMillis,
			durationLabel: item.durationLabel,
			currentTimeLabel: "0:00",
			audioProgress: 0,
			time: item.time,
			messageDate: item.messageDate,
			status,
		};
	}

	return {
		id: item.id,
		role: "user",
		type: "text",
		text: item.text,
		time: item.time,
		messageDate: item.messageDate,
		status,
	};
}

export async function loadFailedOutboxMessages(
	userId?: string,
): Promise<PendingFailedChatMessage[]> {
	try {
		const raw = await AsyncStorage.getItem(buildOutboxStorageKey(userId));
		if (!raw) {
			return [];
		}

		const parsed: unknown = JSON.parse(raw);
		if (!Array.isArray(parsed)) {
			return [];
		}

		const validItems = parsed.filter(isValidOutboxItem);
		if (validItems.length !== parsed.length) {
			await saveFailedOutboxMessages(validItems, userId);
		}
		return validItems;
	} catch {
		return [];
	}
}

async function saveFailedOutboxMessages(
	items: PendingFailedChatMessage[],
	userId?: string,
): Promise<void> {
	try {
		const key = buildOutboxStorageKey(userId);
		if (items.length === 0) {
			await AsyncStorage.removeItem(key);
			return;
		}
		await AsyncStorage.setItem(key, JSON.stringify(items));
	} catch {
		// Ignora falha de persistência local do outbox.
	}
}

export async function upsertFailedOutboxMessage(
	item: PendingFailedChatMessage,
	userId?: string,
): Promise<void> {
	if (!isValidOutboxItem(item)) {
		return;
	}

	const existing = await loadFailedOutboxMessages(userId);
	const filtered = existing.filter((entry) => entry.id !== item.id);
	await saveFailedOutboxMessages([...filtered, item], userId);
}

export async function removeFailedOutboxMessage(
	id: string,
	userId?: string,
): Promise<void> {
	const existing = await loadFailedOutboxMessages(userId);
	const next = existing.filter((entry) => entry.id !== id);
	if (next.length === existing.length) {
		return;
	}
	await saveFailedOutboxMessages(next, userId);
}

export async function flushFailedChatOutbox(userId?: string): Promise<void> {
	if (inFlightFlushPromise) {
		return inFlightFlushPromise;
	}

	inFlightFlushPromise = (async () => {
		const items = await loadFailedOutboxMessages(userId);
		if (items.length === 0) {
			return;
		}

		for (const item of items) {
			const itemId = item.id;
			if (isOutboxMessageInFlight(itemId)) {
				continue;
			}

			if (!isValidOutboxItem(item)) {
				await removeFailedOutboxMessage(itemId, userId);
				const store = chatMessagesStore.getState();
				if (store.messages.some((msg) => msg.id === itemId)) {
					store.setMessages((current) =>
						current.filter((msg) => msg.id !== itemId),
					);
				}
				continue;
			}

			markOutboxMessageInFlight(item.id, true);

			const store = chatMessagesStore.getState();
			const existsInStore = store.messages.some((msg) => msg.id === item.id);
			if (existsInStore) {
				store.setMessages((current) =>
					current.map((msg) =>
						msg.id === item.id ? { ...msg, status: "sending" } : msg,
					),
				);
			}

			try {
				const result =
					item.type === "text"
						? await chatService.createCost({
								message: item.text,
								messageDate: item.messageDate,
								idempotencyKey: item.id,
							})
						: await chatService.createCost({
								audio: {
									uri: item.audioUri as string,
									name: `${item.id}.m4a`,
									mimeType: AUDIO_MIME_TYPE,
									durationMillis: item.durationMillis,
								},
								messageDate: item.messageDate,
								idempotencyKey: item.id,
							});

				await removeFailedOutboxMessage(item.id, userId);

				const latestStore = chatMessagesStore.getState();
				const stillInStore = latestStore.messages.some(
					(msg) => msg.id === item.id,
				);
				if (stillInStore) {
					latestStore.setMessages((current) =>
						current.map((msg) =>
							msg.id === item.id ? { ...msg, status: "sent" } : msg,
						),
					);
					appendCreateCostResult(latestStore.appendMessage, result);
				}
			} catch {
				const latestStore = chatMessagesStore.getState();
				if (latestStore.messages.some((msg) => msg.id === item.id)) {
					latestStore.setMessages((current) =>
						current.map((msg) =>
							msg.id === item.id ? { ...msg, status: "error" } : msg,
						),
					);
				}
			} finally {
				markOutboxMessageInFlight(item.id, false);
			}
		}
	})().finally(() => {
		inFlightFlushPromise = null;
	});

	return inFlightFlushPromise;
}
