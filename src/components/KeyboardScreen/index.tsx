import React, { useRef } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import {
	KeyboardAwareScrollView,
	KeyboardStickyView,
	useReanimatedKeyboardAnimation,
} from "react-native-keyboard-controller";
import Animated, {
	interpolate,
	useAnimatedStyle,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Box } from "@components/Box";
import { theme } from "@theme/theme";

const FOOTER_PADDING_CLOSED_MIN = theme.spacing.s24;
const FOOTER_PADDING_OPENED = theme.spacing.s12;
const DEFAULT_BOTTOM_OFFSET = theme.spacing.s24;

export type KeyboardScreenProps = {
	children: React.ReactNode;
	footer?: React.ReactNode;
	/** Overlay absoluto sobre o scroll (não cobre o footer). */
	contentOverlay?: React.ReactNode;
	bottomOffset?: number;
	extraKeyboardSpace?: number;
	contentContainerStyle?: StyleProp<ViewStyle>;
	style?: StyleProp<ViewStyle>;
	testID?: string;
};

export function KeyboardScreen({
	children,
	footer,
	contentOverlay,
	bottomOffset = DEFAULT_BOTTOM_OFFSET,
	extraKeyboardSpace,
	contentContainerStyle,
	style,
	testID,
}: KeyboardScreenProps) {
	const insets = useSafeAreaInsets();
	const { progress } = useReanimatedKeyboardAnimation();
	const footerHeightRef = useRef(0);
	const [footerHeight, setFooterHeight] = React.useState(0);

	const closedPadding = Math.max(insets.bottom, FOOTER_PADDING_CLOSED_MIN);

	const footerStyle = useAnimatedStyle(
		() => ({
			paddingBottom: interpolate(
				progress.value,
				[0, 1],
				[closedPadding, FOOTER_PADDING_OPENED],
			),
		}),
		[closedPadding],
	);

	return (
		<View style={[{ flex: 1 }, style]}>
			<View style={styles.content}>
				<KeyboardAwareScrollView
					testID={testID}
					bottomOffset={
						footer
							? bottomOffset + footerHeight + FOOTER_PADDING_OPENED
							: bottomOffset
					}
					contentContainerStyle={[{ flexGrow: 1 }, contentContainerStyle]}
					extraKeyboardSpace={extraKeyboardSpace}
					keyboardDismissMode="interactive"
					keyboardShouldPersistTaps="handled"
					showsVerticalScrollIndicator={false}
				>
					{children}
				</KeyboardAwareScrollView>

				{contentOverlay ? (
					<View pointerEvents="box-none" style={styles.overlay}>
						{contentOverlay}
					</View>
				) : null}
			</View>

			{footer ? (
				<KeyboardStickyView style={styles.footer}>
					<Animated.View style={footerStyle}>
						<Box
							onLayout={(event) => {
								const nextHeight = Math.round(event.nativeEvent.layout.height);
								if (nextHeight !== footerHeightRef.current) {
									footerHeightRef.current = nextHeight;
									setFooterHeight(nextHeight);
								}
							}}
						>
							{footer}
						</Box>
					</Animated.View>
				</KeyboardStickyView>
			) : null}
		</View>
	);
}

const styles = StyleSheet.create({
	content: {
		flex: 1,
	},
	overlay: {
		bottom: 0,
		left: 0,
		position: "absolute",
		right: 0,
		top: 0,
		zIndex: 1,
	},
	footer: {
		zIndex: 2,
		elevation: 2,
	},
});
