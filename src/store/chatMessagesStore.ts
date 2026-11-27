import { create } from "zustand";

import type { ChatUiMessage } from "@domain/chat";

/** Evita stack infinito de bolhas na memória (Chat fica montado no pager). */
const MAX_CHAT_MESSAGES = 200;

function trimMessages(messages: ChatUiMessage[]): ChatUiMessage[] {
	if (messages.length <= MAX_CHAT_MESSAGES) {
		return messages;
	}
	return messages.slice(messages.length - MAX_CHAT_MESSAGES);
}

type ChatMessagesStore = {
	messages: ChatUiMessage[];
	historyLoaded: boolean;
	setMessages: (
		updater:
			| ChatUiMessage[]
			| ((current: ChatUiMessage[]) => ChatUiMessage[]),
	) => void;
	appendMessage: (message: ChatUiMessage) => void;
	setHistoryLoaded: (loaded: boolean) => void;
	reset: () => void;
};

export const chatMessagesStore = create<ChatMessagesStore>((set) => ({
	messages: [],
	historyLoaded: false,
	setMessages: (updater) =>
		set((state) => {
			const next =
				typeof updater === "function" ? updater(state.messages) : updater;
			return { messages: trimMessages(next) };
		}),
	appendMessage: (message) =>
		set((state) => ({
			messages: trimMessages([...state.messages, message]),
		})),
	setHistoryLoaded: (loaded) => set({ historyLoaded: loaded }),
	reset: () => set({ messages: [], historyLoaded: false }),
}));
