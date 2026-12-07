import { TextProps as RestyleTextProps, createText } from "@shopify/restyle";
import React from "react";
import { Platform, TextProps as RNTextProps, TextStyle } from "react-native";

import { Theme } from "@theme/theme";

export interface TextProps
	extends Omit<RestyleTextProps<Theme>, "fontWeight">,
		RNTextProps {
	children: React.ReactNode;
	preset?: TextPreset;
	fontWeight?: FontWeight;
}

export type { FontWeight };

type TextPreset =
	| "display_40/48"
	| "headline_32/40"
	| "headline_24/32"
	| "headline_20/25"
	| "headline_18/24"
	| "body_28/32"
	| "body_16/24"
	| "body_16/21"
	| "body_16/20"
	| "body_14/16"
	| "body_14/20"
	| "body_14/19"
	| "body_14/24"
	| "body_12/16"
	| "body_12/14"
	| "body_10/16"
	| "button_16/24"
	| "button_14/24"
	| "button_12/12"
	| "tag_12/16";

type FontWeight = "regular" | "medium" | "semibold" | "bold";

const fontFamilyByWeight = {
	regular: {
		ios: "Montserrat-Regular",
		android: "Montserrat_400Regular",
		default: "Montserrat-Regular",
	},
	medium: {
		ios: "Montserrat-Medium",
		android: "Montserrat_500Medium",
		default: "Montserrat-Medium",
	},
	semibold: {
		ios: "Montserrat-SemiBold",
		android: "Montserrat_600SemiBold",
		default: "Montserrat-SemiBold",
	},
	bold: {
		ios: "Montserrat-Bold",
		android: "Montserrat_700Bold",
		default: "Montserrat-Bold",
	},
} as const;

export const fontSizeMapper: Record<TextPreset, TextStyle> = {
	"display_40/48": { fontSize: 40, lineHeight: 48 },
	"headline_32/40": { fontSize: 32, lineHeight: 40 },
	"headline_24/32": { fontSize: 24, lineHeight: 32 },
	"headline_20/25": { fontSize: 20, lineHeight: 25 },
	"headline_18/24": { fontSize: 18, lineHeight: 24 },
	"body_28/32": { fontSize: 28, lineHeight: 32 },
	"body_16/24": { fontSize: 16, lineHeight: 24 },
	"body_16/21": { fontSize: 16, lineHeight: 21 },
	"body_16/20": { fontSize: 16, lineHeight: 20 },
	"body_14/16": { fontSize: 14, lineHeight: 16 },
	"body_14/20": { fontSize: 14, lineHeight: 20 },
	"body_14/19": { fontSize: 14, lineHeight: 19 },
	"body_14/24": { fontSize: 14, lineHeight: 24 },
	"body_12/16": { fontSize: 12, lineHeight: 16 },
	"body_12/14": { fontSize: 12, lineHeight: 14 },
	"body_10/16": { fontSize: 10, lineHeight: 16 },
	"button_16/24": { fontSize: 16, lineHeight: 24 },
	"button_14/24": { fontSize: 14, lineHeight: 24 },
	"button_12/12": { fontSize: 12, lineHeight: 12 },
	"tag_12/16": { fontSize: 12, lineHeight: 16 },
};

const RESOLVED_FONT_FAMILY: Record<FontWeight, string> = {
	regular: Platform.select(fontFamilyByWeight.regular) as string,
	medium: Platform.select(fontFamilyByWeight.medium) as string,
	semibold: Platform.select(fontFamilyByWeight.semibold) as string,
	bold: Platform.select(fontFamilyByWeight.bold) as string,
};

export function getFontFamily(fontWeight: FontWeight) {
	return RESOLVED_FONT_FAMILY[fontWeight];
}

const RestyleText = createText<Theme>();

export function Text({
	preset = "body_14/20",
	fontWeight = "semibold",
	color = "primary",
	children,
	...textProps
}: TextProps) {
	const textPreset = fontSizeMapper[preset];

	return (
		<RestyleText
			fontFamily={getFontFamily(fontWeight)}
			fontSize={textPreset.fontSize}
			lineHeight={textPreset.lineHeight}
			color={color}
			{...textProps}
		>
			{children}
		</RestyleText>
	);
}
