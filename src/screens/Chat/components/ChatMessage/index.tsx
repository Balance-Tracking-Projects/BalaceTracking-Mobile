import { memo } from "react";

import { Box } from "@components/Box";
import { Text } from "@components/Text";
import type { ChatUiMessage } from "@domain/chat";

import { ChatAudioBubble } from "../ChatAudioBubble";
import { ChatCostCard } from "../ChatCostCard";

type ChatMessageProps = {
	message: ChatUiMessage;
};

export const ChatMessage = memo(function ChatMessage({
	message,
}: ChatMessageProps) {
	const isUser = message.role === "user";

	if (isUser) {
		return (
			<Box alignItems="flex-end" marginBottom="s16" paddingHorizontal="s20">
				{message.time ? (
					<Text
						color="neutral__06"
						fontWeight="regular"
						marginBottom="s6"
						preset="body_12/14"
					>
						{message.time}
					</Text>
				) : null}
				{message.type === "audio" && message.audioUri && message.durationLabel ? (
					<Box opacity={message.status === "sending" ? 0.7 : 1}>
						<ChatAudioBubble
							audioUri={message.audioUri}
							durationLabel={message.durationLabel}
							durationMillis={message.durationMillis}
							messageId={message.id}
						/>
					</Box>
				) : message.type === "text" ? (
					<Box
						backgroundColor="navy"
						borderRadius="s50"
						maxWidth="82%"
						opacity={message.status === "sending" ? 0.7 : 1}
						paddingHorizontal="s16"
						paddingVertical="s12"
					>
						<Text color="white" fontWeight="medium" preset="body_14/20">
							{message.text}
						</Text>
					</Box>
				) : null}
			</Box>
		);
	}

	if (message.type === "cost" && message.cost) {
		return (
			<Box
				alignItems="flex-start"
				gap="s10"
				marginBottom="s16"
				paddingHorizontal="s20"
			>
				{message.text ? (
					<Text color="white" fontWeight="regular" preset="body_14/20">
						{message.text}
					</Text>
				) : null}
				<ChatCostCard
					animateEntrance={message.animateEntrance}
					cost={message.cost}
				/>
			</Box>
		);
	}

	return (
		<Box marginBottom="s16" paddingHorizontal="s20">
			<Text color="white" fontWeight="regular" preset="body_14/20">
				{message.text}
			</Text>
		</Box>
	);
});
