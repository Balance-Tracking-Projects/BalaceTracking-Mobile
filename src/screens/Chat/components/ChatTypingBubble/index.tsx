import { useEffect } from "react";
import Animated, {
	cancelAnimation,
	Easing,
	interpolate,
	useAnimatedStyle,
	useSharedValue,
	withDelay,
	withRepeat,
	withSequence,
	withSpring,
	withTiming,
} from "react-native-reanimated";

import { Box } from "@components/Box";
import { theme } from "@theme/theme";

const DOT_SIZE = 7;
const DOT_STAGGER_MS = 150;
const DOT_BOUNCE_UP_MS = 260;
const DOT_BOUNCE_DOWN_MS = 260;
const DOT_PAUSE_MS = 260;

type TypingDotProps = {
	index: number;
};

function TypingDot({ index }: TypingDotProps) {
	const progress = useSharedValue(0);

	useEffect(() => {
		progress.value = withDelay(
			index * DOT_STAGGER_MS,
			withRepeat(
				withSequence(
					withTiming(1, {
						duration: DOT_BOUNCE_UP_MS,
						easing: Easing.out(Easing.quad),
					}),
					withTiming(0, {
						duration: DOT_BOUNCE_DOWN_MS,
						easing: Easing.in(Easing.quad),
					}),
					withDelay(DOT_PAUSE_MS, withTiming(0, { duration: 0 })),
				),
				-1,
				false,
			),
		);

		return () => {
			cancelAnimation(progress);
		};
	}, [index, progress]);

	const dotStyle = useAnimatedStyle(() => ({
		opacity: interpolate(progress.value, [0, 1], [0.35, 1]),
		transform: [
			{ translateY: interpolate(progress.value, [0, 1], [0, -4]) },
			{ scale: interpolate(progress.value, [0, 1], [0.85, 1.1]) },
		],
	}));

	return (
		<Animated.View
			style={[
				{
					backgroundColor: theme.colors.white,
					borderRadius: DOT_SIZE / 2,
					height: DOT_SIZE,
					width: DOT_SIZE,
				},
				dotStyle,
			]}
		/>
	);
}

export function ChatTypingBubble() {
	const opacity = useSharedValue(0);
	const translateY = useSharedValue(14);
	const scale = useSharedValue(0.88);

	useEffect(() => {
		opacity.value = withTiming(1, {
			duration: 200,
			easing: Easing.out(Easing.cubic),
		});
		translateY.value = withSpring(0, {
			damping: 18,
			stiffness: 240,
			mass: 0.75,
		});
		scale.value = withSpring(1, {
			damping: 16,
			stiffness: 260,
			mass: 0.7,
		});

		return () => {
			cancelAnimation(opacity);
			cancelAnimation(translateY);
			cancelAnimation(scale);
		};
	}, [opacity, scale, translateY]);

	const containerStyle = useAnimatedStyle(() => ({
		opacity: opacity.value,
		transform: [
			{ translateY: translateY.value },
			{ scale: scale.value },
		],
	}));

	return (
		<Box alignItems="flex-start" marginBottom="s16" paddingHorizontal="s20">
			<Animated.View style={containerStyle}>
				<Box
					accessibilityLabel="Processando resposta"
					alignItems="center"
					backgroundColor="navy"
					borderRadius="s20"
					flexDirection="row"
					gap="s6"
					paddingHorizontal="s16"
					paddingVertical="s14"
					style={{
						borderBottomLeftRadius: theme.borderRadii.s4,
						borderColor: "rgba(255, 255, 255, 0.12)",
						borderWidth: 1,
					}}
				>
					<TypingDot index={0} />
					<TypingDot index={1} />
					<TypingDot index={2} />
				</Box>
			</Animated.View>
		</Box>
	);
}
