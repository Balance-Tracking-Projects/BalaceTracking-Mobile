import React from "react";
import { LayoutChangeEvent } from "react-native";
import { useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import Animated, {
	Extrapolation,
	interpolate,
	useAnimatedStyle,
} from "react-native-reanimated";

import { Box } from "@components/Box";

const COLLAPSED_HEIGHT = 0;
const FADE_OUT_PROGRESS = 0.5;
const UNMEASURED_HEIGHT = 0;
const CLIP_STYLE = { overflow: "hidden" } as const;

export type KeyboardCollapsibleProps = {
	children: React.ReactNode;
};

export function KeyboardCollapsible({ children }: KeyboardCollapsibleProps) {
	const { progress } = useReanimatedKeyboardAnimation();
	const [contentHeight, setContentHeight] = React.useState(UNMEASURED_HEIGHT);

	const handleLayout = (event: LayoutChangeEvent) => {
		const { height } = event.nativeEvent.layout;

		if (height > UNMEASURED_HEIGHT) {
			setContentHeight(height);
		}
	};

	const animatedStyle = useAnimatedStyle(() => {
		if (contentHeight === UNMEASURED_HEIGHT) {
			return { height: undefined, opacity: 1 };
		}

		return {
			height: interpolate(
				progress.value,
				[0, 1],
				[contentHeight, COLLAPSED_HEIGHT],
				Extrapolation.CLAMP,
			),
			opacity: interpolate(
				progress.value,
				[0, FADE_OUT_PROGRESS],
				[1, 0],
				Extrapolation.CLAMP,
			),
		};
	}, [contentHeight]);

	return (
		<Animated.View style={[CLIP_STYLE, animatedStyle]}>
			<Box onLayout={handleLayout}>{children}</Box>
		</Animated.View>
	);
}
