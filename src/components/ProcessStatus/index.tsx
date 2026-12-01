import { useEffect, useRef, useState } from "react";
import { ActivityIndicator } from "react-native";
import Animated, {
	Easing,
	useAnimatedStyle,
	useSharedValue,
	withTiming,
} from "react-native-reanimated";

import { Box } from "@components/Box";
import { Text } from "@components/Text";
import { theme, type ThemeColors } from "@theme/theme";

const DEFAULT_MESSAGE_INTERVAL_MS = 4200;
const FADE_DURATION_MS = 700;
const SPINNER_SIZE = "large" as const;

type ProcessStatusProps = {
	messages?: readonly string[];
	title?: string;
	variant?: "light" | "dark";
	minDurationMs?: number;
	messageIntervalMs?: number;
	onReady?: () => void;
};

export function ProcessStatus({
	messages = [],
	title,
	variant = "light",
	minDurationMs,
	messageIntervalMs = DEFAULT_MESSAGE_INTERVAL_MS,
	onReady,
}: ProcessStatusProps) {
	const [displayMessage, setDisplayMessage] = useState(messages[0] ?? "");
	const opacity = useSharedValue(1);
	const onReadyRef = useRef(onReady);
	const readyFiredRef = useRef(false);
	const messageIndexRef = useRef(0);
	const hasMessages = messages.length > 0;

	onReadyRef.current = onReady;

	const titleColor: ThemeColors =
		variant === "light" ? "textPrimary" : "white";
	const messageColor: ThemeColors =
		variant === "light" ? "textSecondary" : "whiteMuted";
	const spinnerColor =
		variant === "light" ? theme.colors.primary : theme.colors.white;

	const messageStyle = useAnimatedStyle(() => ({
		opacity: opacity.value,
	}));

	useEffect(() => {
		if (!hasMessages) {
			return;
		}

		messageIndexRef.current = 0;
		setDisplayMessage(messages[0] ?? "");
		opacity.value = 1;

		if (messages.length <= 1) {
			return;
		}

		const fadeTimeouts: ReturnType<typeof setTimeout>[] = [];

		const advanceMessage = () => {
			opacity.value = withTiming(0, {
				duration: FADE_DURATION_MS,
				easing: Easing.out(Easing.cubic),
			});

			const fadeTimeoutId = setTimeout(() => {
				const nextIndex =
					(messageIndexRef.current + 1) % messages.length;
				messageIndexRef.current = nextIndex;
				setDisplayMessage(messages[nextIndex] ?? "");
				opacity.value = withTiming(1, {
					duration: FADE_DURATION_MS,
					easing: Easing.out(Easing.cubic),
				});
			}, FADE_DURATION_MS);

			fadeTimeouts.push(fadeTimeoutId);
		};

		const intervalId = setInterval(advanceMessage, messageIntervalMs);

		return () => {
			clearInterval(intervalId);
			fadeTimeouts.forEach(clearTimeout);
		};
	}, [hasMessages, messageIntervalMs, messages, opacity]);

	useEffect(() => {
		if (typeof minDurationMs !== "number" || minDurationMs <= 0) {
			return;
		}

		readyFiredRef.current = false;
		const timeoutId = setTimeout(() => {
			if (readyFiredRef.current) {
				return;
			}

			readyFiredRef.current = true;
			onReadyRef.current?.();
		}, minDurationMs);

		return () => clearTimeout(timeoutId);
	}, [minDurationMs]);

	return (
		<Box
			alignItems="center"
			flex={1}
			justifyContent="center"
			paddingHorizontal="s32"
		>
			<ActivityIndicator color={spinnerColor} size={SPINNER_SIZE} />
			{title ? (
				<Text
					color={titleColor}
					fontWeight="bold"
					marginTop="s24"
					preset="headline_24/32"
					textAlign="center"
				>
					{title}
				</Text>
			) : null}
			{hasMessages ? (
				<Animated.View style={messageStyle}>
					<Text
						color={messageColor}
						fontWeight="regular"
						marginTop={title ? "s12" : "s24"}
						preset="body_14/20"
						textAlign="center"
					>
						{displayMessage}
					</Text>
				</Animated.View>
			) : null}
		</Box>
	);
}
