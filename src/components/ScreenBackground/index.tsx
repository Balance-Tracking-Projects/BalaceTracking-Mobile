import {
	createRestyleComponent,
	layout,
	LayoutProps,
	spacing,
	SpacingProps,
} from "@shopify/restyle";
import { LinearGradient, LinearGradientProps } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { PropsWithChildren } from "react";
import {
	SafeAreaView,
	SafeAreaViewProps,
} from "react-native-safe-area-context";

import { Box, createBoxComponent } from "@components/Box";
import { theme, Theme } from "@theme/theme";

const GRADIENT_COLORS = [theme.colors.midnight, theme.colors.navy] as const;
const GRADIENT_START = { x: 0, y: 0 };
const GRADIENT_END = { x: 1, y: 1 };

const GradientBox = createRestyleComponent<
	LayoutProps<Theme> & SpacingProps<Theme> & LinearGradientProps,
	Theme
>([layout, spacing], LinearGradient);

const SafeAreaBox = createBoxComponent<SafeAreaViewProps>(SafeAreaView);

const SAFE_AREA_EDGES: SafeAreaViewProps["edges"] = ["top", "left", "right"];

type ScreenBackgroundProps = PropsWithChildren<{
	variant?: "dark" | "light";
}>;

export function ScreenBackground({
	children,
	variant = "dark",
}: ScreenBackgroundProps) {
	if (variant === "light") {
		return (
			<Box backgroundColor="background_screen" flex={1}>
				<StatusBar style="dark" />
				<SafeAreaBox edges={SAFE_AREA_EDGES} flex={1}>
					{children}
				</SafeAreaBox>
			</Box>
		);
	}

	return (
		<GradientBox
			colors={GRADIENT_COLORS}
			end={GRADIENT_END}
			flex={1}
			start={GRADIENT_START}
		>
			<StatusBar style="light" />
			<SafeAreaBox edges={SAFE_AREA_EDGES} flex={1}>
				{children}
			</SafeAreaBox>
		</GradientBox>
	);
}
