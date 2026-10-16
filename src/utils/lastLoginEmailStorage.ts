import * as SecureStore from "expo-secure-store";

const LAST_LOGIN_EMAIL_KEY = "last_login_email";

export const lastLoginEmailStorage = {
	async get(): Promise<string | null> {
		const email = await SecureStore.getItemAsync(LAST_LOGIN_EMAIL_KEY);
		return email && email.length > 0 ? email : null;
	},

	async save(email: string): Promise<void> {
		const trimmed = email.trim();

		if (!trimmed) {
			return;
		}

		await SecureStore.setItemAsync(LAST_LOGIN_EMAIL_KEY, trimmed);
	},

	async clear(): Promise<void> {
		await SecureStore.deleteItemAsync(LAST_LOGIN_EMAIL_KEY);
	},
};
