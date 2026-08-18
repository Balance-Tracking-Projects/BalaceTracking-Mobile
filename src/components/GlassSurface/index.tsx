import {
	GlassView,
	GlassViewProps,
	isGlassEffectAPIAvailable,
	isLiquidGlassAvailable,
} from "expo-glass-effect";
import { PropsWithChildren } from "react";
import { Platform, StyleSheet } from "react-native";

import { Box, BoxProps, createBoxComponent } from "@components/Box";
import { theme } from "@theme/theme";

const BORDER_WIDTH = StyleSheet.hairlineWidth;

const supportsLiquidGlass =
	Platform.OS === "ios" &&
	isGlassEffectAPIAvailable() &&
	isLiquidGlassAvailable();

const GlassBox = createBoxComponent<GlassViewProps>(GlassView);

export type GlassSurfaceProps = PropsWithChildren<
	BoxProps & {
		interactive?: boolean;
	}
>;

export function GlassSurface({
	children,
	interactive = false,
	...boxProps
}: GlassSurfaceProps) {
	if (supportsLiquidGlass) {
		return (
			<GlassBox
				borderColor="glassBorder"
				borderWidth={BORDER_WIDTH}
				colorScheme="light"
				glassEffectStyle="regular"
				isInteractive={interactive}
				overflow="hidden"
				tintColor={theme.colors.glassTint}
				{...boxProps}
			>
				{children}
			</GlassBox>
		);
	}

	return (
		<Box
			backgroundColor="glassFallback"
			borderColor="glassFallbackBorder"
			borderWidth={BORDER_WIDTH}
			overflow="hidden"
			{...boxProps}
		>
			{children}
		</Box>
	);
}
