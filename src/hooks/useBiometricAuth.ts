import * as LocalAuthentication from "expo-local-authentication";
import { useCallback, useEffect, useState } from "react";

import { canUseBiometrics } from "@utils/biometricAvailability";
import {
	biometricStorage,
	type BiometricCredentials,
} from "@utils/biometricStorage";

export type BiometricAuthenticationResult = {
	credentials: BiometricCredentials | null;
	error?: LocalAuthentication.LocalAuthenticationError;
};

export function useBiometricAuth() {
	const [isReady, setIsReady] = useState(false);
	const [isBiometricEnabled, setIsBiometricEnabled] = useState(false);
	const [emailFromStorage, setEmailFromStorage] = useState<string | null>(
		null,
	);

	useEffect(() => {
		const loadBiometricState = async () => {
			try {
				const optedIn = await biometricStorage.hasOptedIn();
				const credentials = await biometricStorage.getCredentials();

				if (optedIn && credentials) {
					setIsBiometricEnabled(true);
					setEmailFromStorage(credentials.email);
					return;
				}

				if (optedIn && !credentials) {
					await biometricStorage.clear();
				}

				setIsBiometricEnabled(false);
				setEmailFromStorage(null);
			} finally {
				setIsReady(true);
			}
		};

		void loadBiometricState();
	}, []);

	const authenticateWithBiometricResult =
		useCallback(async (): Promise<BiometricAuthenticationResult> => {
			if (!isBiometricEnabled) {
				return { credentials: null };
			}

			const credentials = await biometricStorage.getCredentials();

			if (!credentials) {
				await biometricStorage.clear();
				setIsBiometricEnabled(false);
				setEmailFromStorage(null);
				return { credentials: null };
			}

			try {
				const auth = await LocalAuthentication.authenticateAsync({
					promptMessage: "Entrar no Balancio",
					fallbackLabel: "Digitar a senha",
					cancelLabel: "Digitar a senha",
					disableDeviceFallback: true,
				});

				if (auth.success) {
					return { credentials };
				}

				return { credentials: null, error: auth.error };
			} catch {
				return { credentials: null };
			}
		}, [isBiometricEnabled]);

	const confirmBiometric = useCallback(async (): Promise<boolean> => {
		const available = await canUseBiometrics();

		if (!available) {
			return false;
		}

		try {
			const auth = await LocalAuthentication.authenticateAsync({
				promptMessage: "Ativar login com biometria",
				fallbackLabel: "Cancelar",
				cancelLabel: "Cancelar",
				disableDeviceFallback: true,
			});

			return auth.success;
		} catch {
			return false;
		}
	}, []);

	const saveBiometricCredentials = useCallback(
		async (email: string, password: string) => {
			const available = await canUseBiometrics();

			if (!available) {
				return;
			}

			await biometricStorage.saveCredentials(email, password);
			setIsBiometricEnabled(true);
			setEmailFromStorage(email);
		},
		[],
	);

	const clearBiometricData = useCallback(async () => {
		await biometricStorage.clear();
		setIsBiometricEnabled(false);
		setEmailFromStorage(null);
	}, []);

	return {
		isReady,
		isBiometricEnabled,
		emailFromStorage,
		authenticateWithBiometricResult,
		confirmBiometric,
		saveBiometricCredentials,
		clearBiometricData,
	};
}
