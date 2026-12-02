import { memo, useEffect } from "react";
import { useWindowDimensions } from "react-native";
import {
	setAudioModeAsync,
	useAudioPlayer,
	useAudioPlayerStatus,
} from "expo-audio";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Icon } from "@components/Icon";
import { Text } from "@components/Text";
import { theme } from "@theme/theme";

import { useChatAudioPlayback } from "../ChatAudioPlaybackContext";

const PLAY_SIZE = theme.spacing.s36;
const PLAY_ICON_SIZE = theme.spacing.s20;
const PROGRESS_DOT_SIZE = theme.spacing.s10;
const WAVEFORM_ROW_HEIGHT = theme.spacing.s28;
const BUBBLE_WIDTH_RATIO = 0.78;
const WAVEFORM_HEIGHTS = [
	6, 10, 16, 22, 14, 8, 18, 24, 12, 20, 28, 16, 10, 22, 18, 8, 14, 26, 20, 12, 18,
	24, 10, 16, 22, 14, 8, 12,
];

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
	const { width: windowWidth } = useWindowDimensions();
	const bubbleWidth = compact
		? undefined
		: Math.round(windowWidth * BUBBLE_WIDTH_RATIO);
	const { activeMessageId, setActiveMessageId } = useChatAudioPlayback();

	const player = useAudioPlayer({ uri: audioUri }, { updateInterval: 200 });
	const status = useAudioPlayerStatus(player);

	const fallbackDurationSeconds = durationMillis / 1000;
	const durationSeconds =
		status.duration > 0 ? status.duration : fallbackDurationSeconds;
	const progress =
		durationSeconds > 0
			? Math.min(1, Math.max(0, status.currentTime / durationSeconds))
			: 0;
	const isPlaying = status.playing;
	const currentTimeLabel = formatPlaybackTime(status.currentTime);
	const resolvedDurationLabel =
		durationSeconds > 0
			? formatPlaybackTime(durationSeconds)
			: durationLabel;

	useEffect(() => {
		if (activeMessageId !== messageId && status.playing) {
			player.pause();
		}
	}, [activeMessageId, messageId, player, status.playing]);

	useEffect(() => {
		if (!status.didJustFinish) {
			return;
		}

		void player.seekTo(0);
		setActiveMessageId(null);
	}, [player, setActiveMessageId, status.didJustFinish]);

	const handleTogglePlayback = async () => {
		try {
			await setAudioModeAsync({
				allowsRecording: false,
				playsInSilentMode: true,
			});

			if (isPlaying) {
				player.pause();
				setActiveMessageId(null);
				return;
			}

			if (status.currentTime > 0 && status.didJustFinish) {
				await player.seekTo(0);
			}

			if (
				durationSeconds > 0 &&
				status.currentTime >= durationSeconds - 0.05
			) {
				await player.seekTo(0);
			}

			setActiveMessageId(messageId);
			player.play();
		} catch {
			setActiveMessageId(null);
		}
	};

	return (
		<Box
			backgroundColor="navy"
			borderRadius="s16"
			flex={compact ? 1 : undefined}
			flexDirection="row"
			gap="s12"
			paddingHorizontal="s12"
			paddingVertical="s12"
			style={bubbleWidth ? { width: bubbleWidth } : { minWidth: 0 }}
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
				onPress={() => {
					void handleTogglePlayback();
				}}
				width={PLAY_SIZE}
			>
				<Icon
					color="white"
					icon={isPlaying ? "Pause" : "Play"}
					size={PLAY_ICON_SIZE}
					strokeWidth={2.2}
				/>
			</TouchableOpacityBox>

			<Box flex={1} gap="s6" style={{ minWidth: 0 }}>
				<Box height={WAVEFORM_ROW_HEIGHT} justifyContent="center" overflow="hidden">
					<Box alignItems="center" flexDirection="row" height="100%" paddingRight="s4">
						{WAVEFORM_HEIGHTS.map((height, index) => {
							const barProgress =
								index / Math.max(WAVEFORM_HEIGHTS.length - 1, 1);
							const isPlayed = barProgress <= progress;

							return (
								<Box
									alignItems="center"
									flex={1}
									height="100%"
									justifyContent="center"
									key={`wave-${index}`}
								>
									<Box
										backgroundColor={isPlayed ? "primaryMuted" : "whiteMuted"}
										borderRadius="s2"
										height={height}
										opacity={isPlayed ? 1 : 0.4}
										width={2}
									/>
								</Box>
							);
						})}
					</Box>

					<Box
						backgroundColor="primary"
						borderRadius="s50"
						height={PROGRESS_DOT_SIZE}
						pointerEvents="none"
						style={{
							left: `${progress * 100}%`,
							marginLeft: -PROGRESS_DOT_SIZE / 2,
							position: "absolute",
							top: (WAVEFORM_ROW_HEIGHT - PROGRESS_DOT_SIZE) / 2,
						}}
						width={PROGRESS_DOT_SIZE}
					/>
				</Box>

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
