import * as SecureStore from "expo-secure-store";

import { canUseBiometrics } from "@utils/biometricAvailability";
import { getDeviceId } from "@utils/deviceId";

const EMAIL_KEY = "email_auth_local";
const PASSWORD_KEY = "password_auth_local";
const DEVICE_ID_KEY = "device_id_auth_local";
const ENABLED_KEY = "is_enabled_biometric";
const OPT_IN_KEY = "biometric_opt_in";
const DECLINED_KEY = "biometric_prompt_declined";

export type BiometricCredentials = {
	email: string;
	password: string;
};

export type BiometricSyncOutcome = "updated" | "cleared" | "unchanged";

export const biometricStorage = {
	async getCredentials(): Promise<BiometricCredentials | null> {
		const email = await SecureStore.getItemAsync(EMAIL_KEY);
		const password = await SecureStore.getItemAsync(PASSWORD_KEY);

		if (email && password) {
			return { email, password };
		}

		return null;
	},

	async isEnabled(): Promise<boolean> {
		const enabled = await SecureStore.getItemAsync(ENABLED_KEY);
		return enabled === "true";
	},

	async hasOptedIn(): Promise<boolean> {
		const optedIn = await SecureStore.getItemAsync(OPT_IN_KEY);
		return optedIn === "true";
	},

	async hasDeclinedPrompt(): Promise<boolean> {
		const declined = await SecureStore.getItemAsync(DECLINED_KEY);
		return declined === "true";
	},

	async shouldAskToEnable(): Promise<boolean> {
		const optedIn = await biometricStorage.hasOptedIn();
		const declined = await biometricStorage.hasDeclinedPrompt();
		return !optedIn && !declined;
	},

	async saveCredentials(email: string, password: string): Promise<void> {
		const deviceId = await getDeviceId();
		await SecureStore.setItemAsync(EMAIL_KEY, email);
		await SecureStore.setItemAsync(PASSWORD_KEY, password);
		await SecureStore.setItemAsync(DEVICE_ID_KEY, deviceId);
		await SecureStore.setItemAsync(ENABLED_KEY, "true");
		await SecureStore.setItemAsync(OPT_IN_KEY, "true");
		await SecureStore.setItemAsync(DECLINED_KEY, "false");
	},

	async declinePrompt(): Promise<void> {
		await SecureStore.deleteItemAsync(EMAIL_KEY);
		await SecureStore.deleteItemAsync(PASSWORD_KEY);
		await SecureStore.deleteItemAsync(DEVICE_ID_KEY);
		await SecureStore.setItemAsync(ENABLED_KEY, "false");
		await SecureStore.setItemAsync(OPT_IN_KEY, "false");
		await SecureStore.setItemAsync(DECLINED_KEY, "true");
	},

	async clear(): Promise<void> {
		await biometricStorage.wipeAll();
	},

	async syncPasswordAfterChange(
		email: string,
		newPassword: string,
	): Promise<BiometricSyncOutcome> {
		const [enabled, optedIn, stored] = await Promise.all([
			biometricStorage.isEnabled(),
			biometricStorage.hasOptedIn(),
			biometricStorage.getCredentials(),
		]);

		if (!enabled && !optedIn && !stored) {
			return "unchanged";
		}

		const normalizedEmail = email.trim().toLowerCase();

		if (
			stored &&
			stored.email.trim().toLowerCase() !== normalizedEmail
		) {
			return "unchanged";
		}

		const available = await canUseBiometrics();

		if (available && normalizedEmail.length > 0) {
			try {
				await biometricStorage.saveCredentials(normalizedEmail, newPassword);
				return "updated";
			} catch {
				await biometricStorage.clear();
				return "cleared";
			}
		}

		await biometricStorage.clear();
		return "cleared";
	},

	async wipeAll(): Promise<void> {
		await Promise.all([
			SecureStore.deleteItemAsync(EMAIL_KEY),
			SecureStore.deleteItemAsync(PASSWORD_KEY),
			SecureStore.deleteItemAsync(DEVICE_ID_KEY),
			SecureStore.deleteItemAsync(ENABLED_KEY),
			SecureStore.deleteItemAsync(OPT_IN_KEY),
			SecureStore.deleteItemAsync(DECLINED_KEY),
		]);
	},
};
