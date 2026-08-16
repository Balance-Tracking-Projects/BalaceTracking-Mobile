import {
	backgroundColor,
	BackgroundColorProps,
	border,
	BorderProps,
	boxRestyleFunctions,
	color,
	ColorProps,
	createBox,
	createRestyleComponent,
	layout,
	LayoutProps,
	shadow,
	ShadowProps,
	spacing,
	SpacingProps,
	typography,
	TypographyProps,
} from "@shopify/restyle";
import { LinearGradient, LinearGradientProps } from "expo-linear-gradient";
import React from "react";
import {
	Image,
	ImageBackground,
	ImageBackgroundProps,
	ImageProps,
	ScrollView,
	ScrollViewProps,
	TextInput,
	TextInputProps,
	TouchableOpacity,
	TouchableOpacityProps,
} from "react-native";
import Animated from "react-native-reanimated";

import { Theme } from "@theme/theme";

export const Box = createBox<Theme>();
export const AnimatedBox = Animated.createAnimatedComponent(Box);

export type BoxProps = React.ComponentProps<typeof Box>;
export type AnimatedBoxProps = React.ComponentProps<typeof AnimatedBox>;

export function createBoxComponent<ComponentProps extends object>(
	Component: React.ComponentType<ComponentProps>,
) {
	return createRestyleComponent<BoxProps & ComponentProps, Theme>(
		boxRestyleFunctions,
		Component,
	);
}

export type TouchableOpacityBoxProps = BackgroundColorProps<Theme> &
	SpacingProps<Theme> &
	LayoutProps<Theme> &
	BorderProps<Theme> &
	ShadowProps<Theme> &
	Omit<TouchableOpacityProps, "borderRadius" | "width" | "height">;

export type LinearGradientBoxProps = BackgroundColorProps<Theme> &
	SpacingProps<Theme> &
	LayoutProps<Theme> &
	BorderProps<Theme> &
	Omit<LinearGradientProps, "colors" | "start" | "end"> & {
		colors: LinearGradientProps["colors"];
		start?: LinearGradientProps["start"];
		end?: LinearGradientProps["end"];
	};

export type InputBoxProps = BackgroundColorProps<Theme> &
	ColorProps<Theme> &
	SpacingProps<Theme> &
	LayoutProps<Theme> &
	BorderProps<Theme> &
	TypographyProps<Theme> &
	Omit<TextInputProps, "borderRadius" | "width" | "height">;

export type ImageBackgroundBoxProps = BackgroundColorProps<Theme> &
	SpacingProps<Theme> &
	LayoutProps<Theme> &
	BorderProps<Theme> &
	Omit<ImageBackgroundProps, "borderRadius" | "width" | "height">;

export type ImageBoxProps = SpacingProps<Theme> &
	LayoutProps<Theme> &
	BorderProps<Theme> &
	Omit<ImageProps, "borderRadius" | "width" | "height">;

export type ScrollViewBoxProps = BackgroundColorProps<Theme> &
	SpacingProps<Theme> &
	LayoutProps<Theme> &
	BorderProps<Theme> &
	ScrollViewProps;

export const TouchableOpacityBox = createRestyleComponent<
	TouchableOpacityBoxProps,
	Theme
>([backgroundColor, spacing, layout, border, shadow], TouchableOpacity);

export const LinearGradientBox = createRestyleComponent<
	LinearGradientBoxProps,
	Theme
>([backgroundColor, spacing, layout, border], LinearGradient);

export const InputBox = createRestyleComponent<InputBoxProps, Theme>(
	[backgroundColor, color, spacing, layout, border, typography],
	TextInput,
);

export const ImageBackgroundBox = createRestyleComponent<
	ImageBackgroundBoxProps,
	Theme
>([backgroundColor, spacing, layout, border], ImageBackground);

export const ImageBox = createRestyleComponent<ImageBoxProps, Theme>(
	[spacing, layout, border],
	Image,
);

export const ScrollViewBox = createRestyleComponent<ScrollViewBoxProps, Theme>(
	[backgroundColor, spacing, layout, border],
	ScrollView,
);
