import { createContext, memo, type PropsWithChildren, useContext, useEffect } from "react";
import {
	cancelAnimation,
	Easing,
	type SharedValue,
	useAnimatedStyle,
	useSharedValue,
	withRepeat,
	withTiming,
} from "react-native-reanimated";

import { AnimatedBox } from "@components/Box";
import { theme, type ThemeColors } from "@theme/theme";

const SkeletonPulseContext = createContext<SharedValue<number> | null>(null);

export function SkeletonGroup({ children }: PropsWithChildren) {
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

		return () => {
			cancelAnimation(opacity);
		};
	}, [opacity]);

	return (
		<SkeletonPulseContext.Provider value={opacity}>
			{children}
		</SkeletonPulseContext.Provider>
	);
}

type SkeletonBlockProps = {
	height: number;
	width?: number | `${number}%`;
	borderRadius?: number;
	color?: ThemeColors;
};

function PulsingBox({
	opacity,
	height,
	width,
	borderRadius,
	color,
}: Required<SkeletonBlockProps> & { opacity: SharedValue<number> }) {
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

function StandaloneSkeletonBlock({
	height,
	width,
	borderRadius,
	color,
}: Required<SkeletonBlockProps>) {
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

		return () => {
			cancelAnimation(opacity);
		};
	}, [opacity]);

	return (
		<PulsingBox
			borderRadius={borderRadius}
			color={color}
			height={height}
			opacity={opacity}
			width={width}
		/>
	);
}

export const SkeletonBlock = memo(function SkeletonBlock({
	height,
	width = "100%",
	borderRadius = theme.borderRadii.s8,
	color = "border",
}: SkeletonBlockProps) {
	const sharedOpacity = useContext(SkeletonPulseContext);

	if (sharedOpacity) {
		return (
			<PulsingBox
				borderRadius={borderRadius}
				color={color}
				height={height}
				opacity={sharedOpacity}
				width={width}
			/>
		);
	}

	return (
		<StandaloneSkeletonBlock
			borderRadius={borderRadius}
			color={color}
			height={height}
			width={width}
		/>
	);
});
