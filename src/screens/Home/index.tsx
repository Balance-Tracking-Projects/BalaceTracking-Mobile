import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Box } from "@components/Box";

import { GastosSession } from "./components/GastosSession";

export function Home() {
	const insets = useSafeAreaInsets();

	return (
		<Box backgroundColor="primary" flex={1} style={{ paddingTop: insets.top }}>
			<StatusBar style="light" />
			<GastosSession />
		</Box>
	);
}
