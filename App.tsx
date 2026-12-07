import { ThemeProvider } from "@shopify/restyle";
import * as Notifications from "expo-notifications";
import * as SplashScreen from "expo-splash-screen";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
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
import { sessionStore } from "@store/sessionStore";
import { userStore } from "@store/userStore";
import { applyStoredApiBaseUrl } from "@utils/apiBaseUrl";
import { flushFailedChatOutbox } from "@utils/chatOutbox";
import { syncContasDueNotificationsFromApi } from "@utils/contasDueOsNotification";
import { getDeviceId } from "@utils/deviceId";
import { ensureFreshInstallAuthCleanup } from "@utils/freshInstallAuthCleanup";
import {
	configureNotificationHandler,
	handleOsNotificationResponse,
	syncMonthStartNotifications,
} from "@utils/monthStartOsNotification";
import { theme } from "@theme/theme";

if (__DEV__) {
	require("@config/reactotron");
}

SplashScreen.preventAutoHideAsync();
configureNotificationHandler();

const NOTIFICATION_SYNC_COOLDOWN_MS = 5 * 60 * 1000;

export default function App() {
	const [appIsReady, setAppIsReady] = useState(false);
	const lastNotificationSyncAtRef = useRef(0);
	const isAuthenticated = sessionStore((state) => state.isAuthenticated);
	const requiresPasswordChange = sessionStore(
		(state) => state.requiresPasswordChange,
	);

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
				await Promise.all([applyStoredApiBaseUrl(), getDeviceId()]);
			} finally {
				setAppIsReady(true);
			}
		};

		bootstrap();
	}, []);

	useEffect(() => {
		if (!appIsReady) {
			return;
		}

		const subscription = Notifications.addNotificationResponseReceivedListener(
			(response) => {
				void handleOsNotificationResponse(response);
			},
		);

		void Notifications.getLastNotificationResponseAsync()
			.then((response) => {
				if (response) {
					void handleOsNotificationResponse(response);
				}
			})
			.catch(() => undefined);

		return () => {
			subscription.remove();
		};
	}, [appIsReady]);

	useEffect(() => {
		if (!appIsReady || !isAuthenticated || requiresPasswordChange) {
			return;
		}

		const syncNotifications = (force = false) => {
			const now = Date.now();
			if (
				!force &&
				now - lastNotificationSyncAtRef.current < NOTIFICATION_SYNC_COOLDOWN_MS
			) {
				return;
			}
			lastNotificationSyncAtRef.current = now;
			void syncMonthStartNotifications(userStore.getState().id);
			void syncContasDueNotificationsFromApi();
		};

		syncNotifications(true);
		void flushFailedChatOutbox(userStore.getState().id);

		const appStateSubscription = AppState.addEventListener(
			"change",
			(nextState) => {
				if (nextState === "active") {
					syncNotifications();
					void flushFailedChatOutbox(userStore.getState().id);
				} else if (nextState === "background") {
					void flushFailedChatOutbox(userStore.getState().id);
				}
			},
		);

		return () => {
			appStateSubscription.remove();
		};
	}, [appIsReady, isAuthenticated, requiresPasswordChange]);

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
