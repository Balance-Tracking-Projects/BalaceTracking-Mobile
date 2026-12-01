import { getApps } from "@react-native-firebase/app";
import { getCrashlytics } from "@react-native-firebase/crashlytics";

import { EnvConfig } from "@config/env.config";

export function initializeFirebase() {
	if (EnvConfig.IS_FIREBASE_ENABLED !== true) {
		return;
	}

	if (getApps().length === 0) {
		return;
	}

	if (__DEV__) {
		getCrashlytics().setCrashlyticsCollectionEnabled(false);
	}
}

export function isFirebaseInitialized(): boolean {
	try {
		return getApps().length > 0;
	} catch {
		return false;
	}
}
