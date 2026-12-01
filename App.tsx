import { ThemeProvider } from "@shopify/restyle";
import * as SplashScreen from "expo-splash-screen";
import { useCallback, useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
// TEMP: push/OneSignal desabilitado — Personal Team não suporta Push Notifications.
// Reativar quando houver Apple Developer pago + entitlements de push.
// import { OneSignal } from "react-native-onesignal";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { Box } from "@components/Box";
import Routes from "@routes/index";
import {
	initializeAnalytics,
	initializeCrashlytics,
	initializeFirebase,
	initializePerformance,
} from "@sdks/sdkHub";
import { applyStoredApiBaseUrl } from "@utils/apiBaseUrl";
import { getDeviceId } from "@utils/deviceId";
import { ensureFreshInstallAuthCleanup } from "@utils/freshInstallAuthCleanup";
import { theme } from "@theme/theme";

if (__DEV__) {
	require("@config/reactotron");
}

SplashScreen.preventAutoHideAsync();

export default function App() {
	const [appIsReady, setAppIsReady] = useState(false);

	useEffect(() => {
		const bootstrap = async () => {
			initializeFirebase();
			initializeAnalytics();
			initializeCrashlytics();
			initializePerformance();

			// TEMP: push/OneSignal desabilitado para prebuild/build com Personal Team.
			// const appId = process.env.EXPO_PUBLIC_ONESIGNAL_APP_ID;
			// if (appId) {
			// 	OneSignal.initialize(appId);
			// }

			try {
				await ensureFreshInstallAuthCleanup();
				await applyStoredApiBaseUrl();
				await getDeviceId();
			} finally {
				setAppIsReady(true);
			}
		};

		bootstrap();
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
		<GestureHandlerRootView style={{ flex: 1 }}>
			<ThemeProvider theme={theme}>
				<SafeAreaProvider>
					<KeyboardProvider>
						<Box flex={1} onLayout={onLayoutRootView}>
							<Routes />
						</Box>
					</KeyboardProvider>
				</SafeAreaProvider>
			</ThemeProvider>
		</GestureHandlerRootView>
	);
}
