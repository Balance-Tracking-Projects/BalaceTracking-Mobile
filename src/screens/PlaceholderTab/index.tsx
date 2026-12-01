import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Box } from "@components/Box";
import { theme } from "@theme/theme";

const TAB_BAR_CLEARANCE = theme.spacing.s100;

type PlaceholderTabScreenProps = {
	backgroundColor?: "primary" | "surface" | "background_screen";
};

export function PlaceholderTabScreen({
	backgroundColor = "background_screen",
}: PlaceholderTabScreenProps) {
	const insets = useSafeAreaInsets();

	return (
		<Box
			backgroundColor={backgroundColor}
			flex={1}
			style={{ paddingBottom: TAB_BAR_CLEARANCE + insets.bottom }}
		>
			<StatusBar style="dark" />
		</Box>
	);
}
