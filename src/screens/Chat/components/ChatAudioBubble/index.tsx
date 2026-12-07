import { memo, useCallback } from "react";
import { Dimensions, StyleSheet, View } from "react-native";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Icon } from "@components/Icon";
import { Text } from "@components/Text";
import { theme } from "@theme/theme";

import {
	chatAudioPlaybackStore,
	toggleAudioPlayback,
} from "../ChatAudioPlaybackContext";

const PLAY_SIZE = theme.spacing.s36;
const PLAY_ICON_SIZE = theme.spacing.s20;
const PROGRESS_DOT_SIZE = theme.spacing.s10;
const WAVEFORM_ROW_HEIGHT = theme.spacing.s28;
const BUBBLE_WIDTH_RATIO = 0.78;
const BUBBLE_WIDTH = Math.round(
	Dimensions.get("window").width * BUBBLE_WIDTH_RATIO,
);
const WAVEFORM_HEIGHTS = [
	6, 10, 16, 22, 14, 8, 18, 24, 12, 20, 28, 16, 10, 22, 18, 8, 14, 26, 20, 12, 18,
	24, 10, 16, 22, 14, 8, 12,
];
const WAVEFORM_DENOMINATOR = Math.max(WAVEFORM_HEIGHTS.length - 1, 1);

type ChatAudioBubbleProps = {
	messageId: string;
	audioUri: string;
	durationLabel: string;
	durationMillis?: number;
	/** Quando true, ocupa a largura do pai em vez de % da tela (composer). */
	compact?: boolean;
};

function formatPlaybackTime(seconds: number): string {
	const totalSeconds = Math.max(0, Math.floor(seconds));
	const minutes = Math.floor(totalSeconds / 60);
	const remainingSeconds = totalSeconds % 60;
	return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

export const ChatAudioBubble = memo(function ChatAudioBubble({
	messageId,
	audioUri,
	durationLabel,
	durationMillis = 0,
	compact = false,
}: ChatAudioBubbleProps) {
	const isActive = chatAudioPlaybackStore(
		(state) => state.activeMessageId === messageId,
	);
	const isPlaying = chatAudioPlaybackStore(
		(state) => state.activeMessageId === messageId && state.isPlaying,
	);
	const currentTime = chatAudioPlaybackStore((state) =>
		state.activeMessageId === messageId ? state.currentTime : 0,
	);
	const activeDuration = chatAudioPlaybackStore((state) =>
		state.activeMessageId === messageId ? state.duration : 0,
	);

	const fallbackDurationSeconds = durationMillis / 1000;
	const durationSeconds =
		isActive && activeDuration > 0
			? activeDuration
			: fallbackDurationSeconds;
	const progress =
		durationSeconds > 0
			? Math.min(1, Math.max(0, currentTime / durationSeconds))
			: 0;
	const currentTimeLabel = formatPlaybackTime(currentTime);
	const resolvedDurationLabel =
		durationSeconds > 0
			? formatPlaybackTime(durationSeconds)
			: durationLabel;

	const handleTogglePlayback = useCallback(() => {
		void toggleAudioPlayback(messageId, audioUri, fallbackDurationSeconds);
	}, [audioUri, fallbackDurationSeconds, messageId]);

	return (
		<Box
			backgroundColor="navy"
			borderRadius="s16"
			flex={compact ? 1 : undefined}
			flexDirection="row"
			gap="s12"
			paddingHorizontal="s12"
			paddingVertical="s12"
			style={compact ? styles.compactContainer : styles.bubbleContainer}
		>
			<TouchableOpacityBox
				accessibilityLabel={isPlaying ? "Pausar áudio" : "Reproduzir áudio"}
				accessibilityRole="button"
				alignItems="center"
				alignSelf="center"
				backgroundColor="midnight"
				borderRadius="s50"
				height={PLAY_SIZE}
				justifyContent="center"
				onPress={handleTogglePlayback}
				width={PLAY_SIZE}
			>
				<Icon
					color="white"
					icon={isPlaying ? "Pause" : "Play"}
					size={PLAY_ICON_SIZE}
					strokeWidth={2.2}
				/>
			</TouchableOpacityBox>

			<Box flex={1} gap="s6" style={styles.contentColumn}>
				<View style={styles.waveformContainer}>
					<View style={styles.waveformRow}>
						{WAVEFORM_HEIGHTS.map((height, index) => {
							const barProgress = index / WAVEFORM_DENOMINATOR;
							const isPlayed = barProgress <= progress;

							return (
								<View key={`wave-${index}`} style={styles.waveSlot}>
									<View
										style={[
											styles.waveBar,
											{ height },
											isPlayed ? styles.waveBarPlayed : styles.waveBarIdle,
										]}
									/>
								</View>
							);
						})}
					</View>

					<View
						pointerEvents="none"
						style={[
							styles.progressDot,
							{ left: `${progress * 100}%` },
						]}
					/>
				</View>

				<Box flexDirection="row" justifyContent="space-between">
					<Text color="whiteMuted" fontWeight="regular" preset="body_12/14">
						{currentTimeLabel}
					</Text>
					<Text color="whiteMuted" fontWeight="regular" preset="body_12/14">
						{resolvedDurationLabel}
					</Text>
				</Box>
			</Box>
		</Box>
	);
});

const styles = StyleSheet.create({
	bubbleContainer: {
		width: BUBBLE_WIDTH,
	},
	compactContainer: {
		minWidth: 0,
	},
	contentColumn: {
		minWidth: 0,
	},
	waveformContainer: {
		height: WAVEFORM_ROW_HEIGHT,
		justifyContent: "center",
		overflow: "hidden",
	},
	waveformRow: {
		alignItems: "center",
		flexDirection: "row",
		height: "100%",
		paddingRight: theme.spacing.s4,
	},
	waveSlot: {
		alignItems: "center",
		flex: 1,
		height: "100%",
		justifyContent: "center",
	},
	waveBar: {
		borderRadius: theme.borderRadii.s2,
		width: 2,
	},
	waveBarPlayed: {
		backgroundColor: theme.colors.primaryMuted,
		opacity: 1,
	},
	waveBarIdle: {
		backgroundColor: theme.colors.whiteMuted,
		opacity: 0.4,
	},
	progressDot: {
		backgroundColor: theme.colors.primary,
		borderRadius: theme.borderRadii.s50,
		height: PROGRESS_DOT_SIZE,
		marginLeft: -PROGRESS_DOT_SIZE / 2,
		position: "absolute",
		top: (WAVEFORM_ROW_HEIGHT - PROGRESS_DOT_SIZE) / 2,
		width: PROGRESS_DOT_SIZE,
	},
});
