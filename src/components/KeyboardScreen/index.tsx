import React from "react";
import {
	KeyboardAvoidingView,
	KeyboardAvoidingViewProps,
	useReanimatedKeyboardAnimation,
} from "react-native-keyboard-controller";
import Animated, {
	interpolate,
	useAnimatedStyle,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Box, createBoxComponent, ScrollViewBox } from "@components/Box";
import { theme } from "@theme/theme";

const FOOTER_PADDING_BOTTOM = theme.spacing.s8;

const KeyboardAvoidingBox =
	createBoxComponent<KeyboardAvoidingViewProps>(KeyboardAvoidingView);

export type KeyboardScreenProps = {
	children: React.ReactNode;
	footer?: React.ReactNode;
	testID?: string;
};

export function KeyboardScreen({
	children,
	footer,
	testID,
}: KeyboardScreenProps) {
	const insets = useSafeAreaInsets();
	const { progress } = useReanimatedKeyboardAnimation();

	const footerStyle = useAnimatedStyle(
		() => ({
			paddingBottom: interpolate(
				progress.value,
				[0, 1],
				[insets.bottom + FOOTER_PADDING_BOTTOM, FOOTER_PADDING_BOTTOM],
			),
		}),
		[insets.bottom],
	);

	return (
		<KeyboardAvoidingBox behavior="padding" flex={1}>
			<ScrollViewBox
				testID={testID}
				flex={1}
				keyboardShouldPersistTaps="handled"
				showsVerticalScrollIndicator={false}
			>
				<Box flexGrow={1}>{children}</Box>
			</ScrollViewBox>

			{footer ? (
				<Animated.View style={footerStyle}>{footer}</Animated.View>
			) : null}
		</KeyboardAvoidingBox>
	);
}
