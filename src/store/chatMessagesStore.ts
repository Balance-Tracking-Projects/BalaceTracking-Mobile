import { create } from "zustand";

import type { ChatUiMessage } from "@domain/chat";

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
		set((state) => ({
			messages:
				typeof updater === "function" ? updater(state.messages) : updater,
		})),
	appendMessage: (message) =>
		set((state) => ({
			messages: [...state.messages, message],
		})),
	setHistoryLoaded: (loaded) => set({ historyLoaded: loaded }),
	reset: () => set({ messages: [], historyLoaded: false }),
}));
