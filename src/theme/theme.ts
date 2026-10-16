import { createTheme } from "@shopify/restyle";
import Constants from "expo-constants";
import { Platform } from "react-native";

import { EnvConfig } from "@config/env.config";

const appConfig = EnvConfig || (Constants.expoConfig as any)?.extra || {};

const palette = {
	primary: appConfig.PRIMARY_COLOR,
	secondary: appConfig.SECONDARY_COLOR,

	white: "#FFFFFF",
	black: "#000000",
	midnight: "#102A3A",
	navy: "#173B4A",
	background_screen: "#E9F0F2",
	surface: "#FFFFFF",
	surfaceMuted: "#F1F7F9",
	textPrimary: "#092238",
	textSecondary: "#5D7182",
	neutral__01: "#092238",
	neutral__06: "#A8B8C3",
	neutral__07: "#5D7182",
	border: "rgba(53, 107, 125, 0.16)",
	glassBorder: "rgba(255, 255, 255, 0.32)",
	glassSurface: "rgba(255, 255, 255, 0.78)",
	glassTint: "rgba(255, 255, 255, 0.28)",
	glassFallback: "rgba(255, 255, 255, 0.9)",
	glassFallbackBorder: "rgba(255, 255, 255, 0.4)",
	inputSurface: "rgba(255, 255, 255, 0.82)",
	whiteMuted: "rgba(255, 255, 255, 0.68)",
	whiteSubtle: "rgba(255, 255, 255, 0.1)",
	transparent: "rgba(0,0,0,0)",
	error: "#C04545",
	success: "#2F8F6B",
	primaryMuted: "#8BB3BE",
};

export const theme = createTheme({
	colors: palette,

	fonts: {
		regular: Platform.select({
			ios: "Montserrat-Regular",
			android: "Montserrat_400Regular",
			default: "Montserrat-Regular",
		}) as string,
		medium: Platform.select({
			ios: "Montserrat-Medium",
			android: "Montserrat_500Medium",
			default: "Montserrat-Medium",
		}) as string,
		semibold: Platform.select({
			ios: "Montserrat-SemiBold",
			android: "Montserrat_600SemiBold",
			default: "Montserrat-SemiBold",
		}) as string,
		bold: Platform.select({
			ios: "Montserrat-Bold",
			android: "Montserrat_700Bold",
			default: "Montserrat-Bold",
		}) as string,
	},

	borderRadii: {
		s2: 2,
		s4: 4,
		s8: 8,
		s10: 10,
		s12: 12,
		s14: 14,
		s16: 16,
		s20: 20,
		s24: 24,
		s28: 28,
		s32: 32,
		s50: 50,
	},

	spacing: {
		s0: 0,
		s2: 2,
		s4: 4,
		s6: 6,
		s8: 8,
		s10: 10,
		s12: 12,
		s14: 14,
		s16: 16,
		s18: 18,
		s20: 20,
		s22: 22,
		s24: 24,
		s26: 26,
		s28: 28,
		s30: 30,
		s32: 32,
		s34: 34,
		s36: 36,
		s40: 40,
		s48: 48,
		s50: 50,
		s56: 56,
		s60: 60,
		s64: 64,
		s72: 72,
		s90: 90,
		s96: 96,
		s100: 100,
		s120: 120,
	},

	textVariants: {
		defaults: {},
	},

	zIndices: {
		base: 0,
		content: 1,
		overlay: 10,
		modal: 20,
	},
});

export type Theme = typeof theme;
export type ThemeColors = keyof Theme["colors"];
