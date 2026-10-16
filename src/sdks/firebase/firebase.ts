import { getAnalytics } from "@react-native-firebase/analytics";
import { getApps } from "@react-native-firebase/app";
import { getCrashlytics } from "@react-native-firebase/crashlytics";
import { getPerformance } from "@react-native-firebase/perf";

import { EnvConfig } from "@config/env.config";
import { firebaseErrorMessageStore } from "@store/firebaseErrorMessageStore";

function getAnalyticsInstance() {
	if (getApps().length === 0) {
		return null;
	}

	return getAnalytics();
}

function getCrashlyticsInstance() {
	if (getApps().length === 0) {
		return null;
	}

	return getCrashlytics();
}

function getPerfInstance() {
	if (getApps().length === 0) {
		return null;
	}

	return getPerformance();
}

export async function captureAndRecordError(eventName: string): Promise<void> {
	const crashlytics = getCrashlyticsInstance();

	if (!crashlytics) {
		return;
	}

	firebaseErrorMessageStore.getState().setFirebaseErrorMessage({
		version: EnvConfig.APP_VERSION,
	});

	const payload = firebaseErrorMessageStore.getState().firebaseErrorMessage;

	crashlytics.recordError(
		new Error(JSON.stringify(payload ?? {})),
		`CustomError_${eventName}`,
	);

	firebaseErrorMessageStore.getState().setFirebaseErrorMessage(null);
}

export function initializeAnalytics() {
	getAnalyticsInstance();
}

export function initializeCrashlytics() {
	getCrashlyticsInstance();
}

export function initializePerformance() {
	getPerfInstance();
}

export function firebaseUserID(userID: string) {
	const analytics = getAnalyticsInstance();
	const crashlytics = getCrashlyticsInstance();

	if (analytics) {
		analytics.setUserId(userID);
	}

	if (crashlytics) {
		crashlytics.setUserId(userID);
	}
}
