import type { LucideIcon } from "lucide-react-native";
import { StyleSheet, TextInputProps } from "react-native";

import { Box, InputBox } from "@components/Box";
import { fontSizeMapper, getFontFamily, Text } from "@components/Text";
import { theme } from "@theme/theme";

const FIELD_HEIGHT = theme.spacing.s56;
const BORDER_WIDTH = StyleSheet.hairlineWidth;
const ICON_SIZE = theme.spacing.s20;
const ICON_STROKE_WIDTH = 2.1;
const INPUT_PRESET = fontSizeMapper["body_14/20"];
const INPUT_FONT_FAMILY = getFontFamily("medium");

export type FormFieldProps = TextInputProps & {
	icon: LucideIcon;
	label?: string;
};

export function FormField({
	icon: Icon,
	label,
	...inputProps
}: FormFieldProps) {
	return (
		<Box width="100%">
			{label ? (
				<Text
					color="textPrimary"
					fontWeight="semibold"
					marginBottom="s8"
					preset="body_12/16"
				>
					{label}
				</Text>
			) : null}

			<Box
				alignItems="center"
				backgroundColor="inputSurface"
				borderColor="border"
				borderRadius="s16"
				borderWidth={BORDER_WIDTH}
				flexDirection="row"
				gap="s12"
				height={FIELD_HEIGHT}
				paddingHorizontal="s16"
			>
				<Icon
					color={theme.colors.primary}
					size={ICON_SIZE}
					strokeWidth={ICON_STROKE_WIDTH}
				/>
				<InputBox
					color="textPrimary"
					flex={1}
					fontFamily={INPUT_FONT_FAMILY}
					fontSize={INPUT_PRESET.fontSize}
					height="100%"
					paddingVertical="s0"
					placeholderTextColor={theme.colors.neutral__06}
					selectionColor={theme.colors.primary}
					{...inputProps}
				/>
			</Box>
		</Box>
	);
}
