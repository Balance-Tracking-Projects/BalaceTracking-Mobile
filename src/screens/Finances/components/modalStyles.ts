import { StyleSheet } from "react-native";

import { theme } from "@theme/theme";

export const financesModalStyles = StyleSheet.create({
	overlay: {
		alignItems: "center",
		backgroundColor: "rgba(9, 34, 56, 0.45)",
		flex: 1,
		justifyContent: "center",
		paddingHorizontal: theme.spacing.s24,
	},
	sheet: {
		backgroundColor: theme.colors.surface,
		borderRadius: theme.borderRadii.s20,
		gap: theme.spacing.s12,
		padding: theme.spacing.s20,
		width: "100%",
	},
	input: {
		borderColor: theme.colors.border,
		borderRadius: theme.borderRadii.s16,
		borderWidth: 1,
		color: theme.colors.textPrimary,
		fontFamily: theme.fonts.semibold,
		fontSize: 16,
		marginTop: theme.spacing.s4,
		paddingHorizontal: theme.spacing.s16,
		paddingVertical: theme.spacing.s14,
	},
});
