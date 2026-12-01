import { useEffect } from "react";
import {
	Easing,
	useAnimatedStyle,
	useSharedValue,
	withRepeat,
	withTiming,
} from "react-native-reanimated";

import { AnimatedBox } from "@components/Box";
import { theme, type ThemeColors } from "@theme/theme";

type SkeletonBlockProps = {
	height: number;
	width?: number | `${number}%`;
	borderRadius?: number;
	color?: ThemeColors;
};

export function SkeletonBlock({
	height,
	width = "100%",
	borderRadius = theme.borderRadii.s8,
	color = "border",
}: SkeletonBlockProps) {
	const opacity = useSharedValue(0.35);

	useEffect(() => {
		opacity.value = withRepeat(
			withTiming(0.85, {
				duration: 900,
				easing: Easing.inOut(Easing.ease),
			}),
			-1,
			true,
		);
	}, [opacity]);

	const animatedStyle = useAnimatedStyle(() => ({
		opacity: opacity.value,
	}));

	return (
		<AnimatedBox
			backgroundColor={color}
			style={[
				animatedStyle,
				{
					borderRadius,
					height,
					width,
				},
			]}
		/>
	);
}
