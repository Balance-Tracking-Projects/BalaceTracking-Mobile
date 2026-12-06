import { memo } from "react";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Text } from "@components/Text";
import type { ChatUiMessage } from "@domain/chat";
import { theme } from "@theme/theme";

import { ChatAudioBubble } from "../ChatAudioBubble";
import { ChatCostCard } from "../ChatCostCard";

type ChatMessageProps = {
	message: ChatUiMessage;
	onRetry?: (messageId: string) => void;
};

export const ChatMessage = memo(function ChatMessage({
	message,
	onRetry,
}: ChatMessageProps) {
	const isUser = message.role === "user";

	if (isUser) {
		const isError = message.status === "error";
		const isSending = message.status === "sending";

		const bubbleContent =
			message.type === "audio" && message.audioUri && message.durationLabel ? (
				<Box
					opacity={isSending ? 0.7 : 1}
					style={
						isError
							? {
									borderColor: theme.colors.error,
									borderRadius: theme.borderRadii.s16,
									borderWidth: 1,
								}
							: undefined
					}
				>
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
					opacity={isSending ? 0.7 : 1}
					paddingHorizontal="s16"
					paddingVertical="s12"
					style={
						isError
							? {
									borderColor: theme.colors.error,
									borderWidth: 1,
								}
							: undefined
					}
				>
					<Text color="white" fontWeight="medium" preset="body_14/20">
						{message.text}
					</Text>
				</Box>
			) : null;

		const bubbleWithBadge = bubbleContent ? (
			<Box style={{ position: "relative" }}>
				{bubbleContent}
				{isError ? (
					<Box
						alignItems="center"
						backgroundColor="error"
						borderRadius="s50"
						height={20}
						justifyContent="center"
						pointerEvents="none"
						style={{
							borderColor: theme.colors.midnight,
							borderWidth: 2,
							bottom: -5,
							position: "absolute",
							right: -5,
						}}
						width={20}
					>
						<Text
							color="white"
							fontWeight="bold"
							preset="body_12/14"
							style={{ fontSize: 11, lineHeight: 13 }}
						>
							!
						</Text>
					</Box>
				) : null}
			</Box>
		) : null;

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
				{bubbleWithBadge ? (
					isError ? (
						<TouchableOpacityBox
							accessibilityLabel="Mensagem não enviada. Toque para reenviar."
							accessibilityRole="button"
							activeOpacity={0.8}
							alignItems="flex-end"
							onPress={() => onRetry?.(message.id)}
						>
							{bubbleWithBadge}
							<Text
								color="error"
								fontWeight="medium"
								marginTop="s6"
								preset="body_12/14"
							>
								Toque para reenviar
							</Text>
						</TouchableOpacityBox>
					) : (
						bubbleWithBadge
					)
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
