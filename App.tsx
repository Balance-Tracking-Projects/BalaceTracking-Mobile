import { ThemeProvider } from "@shopify/restyle";
import * as SplashScreen from "expo-splash-screen";
import { useCallback, useEffect, useState } from "react";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { OneSignal } from "react-native-onesignal";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { Box } from "@components/Box";
import { LoginScreen } from "@screens/Login";
import { theme } from "@theme/theme";

if (__DEV__) {
	require("./ReactotronConfig");
}

SplashScreen.preventAutoHideAsync();

export default function App() {
	const [appIsReady, setAppIsReady] = useState(false);

	useEffect(() => {
		const appId = process.env.EXPO_PUBLIC_ONESIGNAL_APP_ID;

		if (appId) {
			OneSignal.initialize(appId);
		}

		setAppIsReady(true);
	}, []);

	const onLayoutRootView = useCallback(() => {
		if (appIsReady) {
			SplashScreen.hideAsync();
		}
	}, [appIsReady]);

	if (!appIsReady) {
		return null;
	}

	return (
		<ThemeProvider theme={theme}>
			<SafeAreaProvider>
				<KeyboardProvider>
					<Box flex={1} onLayout={onLayoutRootView}>
						<LoginScreen />
					</Box>
				</KeyboardProvider>
			</SafeAreaProvider>
		</ThemeProvider>
	);
}
