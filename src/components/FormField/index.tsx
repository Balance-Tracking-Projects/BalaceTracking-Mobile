import { useState } from "react";
import { StyleSheet, TextInputProps } from "react-native";

import { Box, InputBox, TouchableOpacityBox } from "@components/Box";
import { Icon, type IconName } from "@components/Icon";
import { fontSizeMapper, getFontFamily, Text } from "@components/Text";
import { theme, ThemeColors } from "@theme/theme";

const FIELD_HEIGHT = theme.spacing.s56;
const BORDER_WIDTH = StyleSheet.hairlineWidth;
const ICON_SIZE = theme.spacing.s20;
const ICON_STROKE_WIDTH = 2.1;
const INPUT_PRESET = fontSizeMapper["body_14/20"];
const INPUT_FONT_FAMILY = getFontFamily("medium");

export type FormFieldProps = TextInputProps & {
	icon?: IconName;
	label?: string;
	labelColor?: ThemeColors;
	showPasswordToggle?: boolean;
	transparentBackground?: boolean;
	/** Inputs sobre fundo escuro (ex.: ScreenBackground). */
	variant?: "default" | "dark";
};

export function FormField({
	icon,
	label,
	labelColor = "textPrimary",
	showPasswordToggle = false,
	secureTextEntry,
	transparentBackground = false,
	variant = "default",
	...inputProps
}: FormFieldProps) {
	const [isPasswordVisible, setIsPasswordVisible] = useState(false);
	const isSecure = showPasswordToggle
		? !isPasswordVisible
		: Boolean(secureTextEntry);
	const isDark = variant === "dark";

	return (
		<Box width="100%">
			{label ? (
				<Text
					color={labelColor}
					fontWeight="semibold"
					marginBottom="s8"
					preset="body_12/16"
				>
					{label}
				</Text>
			) : null}

			<Box
				alignItems="center"
				backgroundColor={
					isDark
						? "whiteSubtle"
						: transparentBackground
							? "transparent"
							: "inputSurface"
				}
				borderColor={isDark ? "glassBorder" : "border"}
				borderRadius="s16"
				borderWidth={isDark ? 1 : BORDER_WIDTH}
				flexDirection="row"
				gap="s12"
				height={FIELD_HEIGHT}
				paddingHorizontal="s16"
			>
				{icon ? (
					<Icon
						color={isDark ? "whiteMuted" : "primary"}
						icon={icon}
						size={ICON_SIZE}
						strokeWidth={ICON_STROKE_WIDTH}
					/>
				) : null}
				<InputBox
					color={isDark ? "white" : "textPrimary"}
					flex={1}
					fontFamily={INPUT_FONT_FAMILY}
					fontSize={INPUT_PRESET.fontSize}
					height="100%"
					paddingVertical="s0"
					placeholderTextColor={
						isDark ? theme.colors.whiteMuted : theme.colors.neutral__06
					}
					secureTextEntry={isSecure}
					selectionColor={theme.colors.primary}
					{...inputProps}
				/>
				{showPasswordToggle ? (
					<TouchableOpacityBox
						accessibilityLabel={
							isPasswordVisible ? "Ocultar senha" : "Mostrar senha"
						}
						accessibilityRole="button"
						hitSlop={theme.spacing.s8}
						onPress={() => setIsPasswordVisible((current) => !current)}
						padding="s4"
					>
						<Icon
							color={isDark ? "whiteMuted" : "textSecondary"}
							icon={isPasswordVisible ? "EyeOff" : "Eye"}
							size={ICON_SIZE}
							strokeWidth={ICON_STROKE_WIDTH}
						/>
					</TouchableOpacityBox>
				) : null}
			</Box>
		</Box>
	);
}
