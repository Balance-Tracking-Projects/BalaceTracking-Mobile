import { EnvConfig } from "@config/env.config";

import * as firebase from "./firebase";
import { isFirebaseInitialized } from "./firebaseInit";

function canUseFirebase(): boolean {
	return EnvConfig.IS_FIREBASE_ENABLED === true && isFirebaseInitialized();
}

export async function captureAndRecordError(eventName: string): Promise<void> {
	if (!canUseFirebase()) {
		return;
	}

	await firebase.captureAndRecordError(eventName);
}

export function initializeAnalytics() {
	if (canUseFirebase()) {
		firebase.initializeAnalytics();
	}
}

export function initializeCrashlytics() {
	if (canUseFirebase()) {
		firebase.initializeCrashlytics();
	}
}

export function initializePerformance() {
	if (canUseFirebase()) {
		firebase.initializePerformance();
	}
}

export function firebaseUserID(userID: string) {
	if (canUseFirebase()) {
		firebase.firebaseUserID(userID);
	}
}
