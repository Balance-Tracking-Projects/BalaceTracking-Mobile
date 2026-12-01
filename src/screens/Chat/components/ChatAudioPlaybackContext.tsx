import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

type ChatAudioPlaybackContextValue = {
	activeMessageId: string | null;
	setActiveMessageId: (messageId: string | null) => void;
};

const ChatAudioPlaybackContext =
	createContext<ChatAudioPlaybackContextValue | null>(null);

export function ChatAudioPlaybackProvider({ children }: { children: ReactNode }) {
	const [activeMessageId, setActiveMessageId] = useState<string | null>(null);

	const value = useMemo(
		() => ({
			activeMessageId,
			setActiveMessageId,
		}),
		[activeMessageId],
	);

	return (
		<ChatAudioPlaybackContext.Provider value={value}>
			{children}
		</ChatAudioPlaybackContext.Provider>
	);
}

export function useChatAudioPlayback() {
	const context = useContext(ChatAudioPlaybackContext);

	if (!context) {
		throw new Error(
			"useChatAudioPlayback must be used within ChatAudioPlaybackProvider",
		);
	}

	return context;
}
