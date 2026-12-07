import { useFocusEffect } from "@react-navigation/native";
import * as LocalAuthentication from "expo-local-authentication";
import { useCallback, useState } from "react";

import { sessionCredentialsStore } from "@store/sessionCredentialsStore";
import { userStore } from "@store/userStore";
import { canUseBiometrics } from "@utils/biometricAvailability";
import { biometricStorage } from "@utils/biometricStorage";

export function useProfileBiometric() {
	const [isLoading, setIsLoading] = useState(true);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isBiometricRegistered, setIsBiometricRegistered] = useState(false);
	const [errorMessage, setErrorMessage] = useState("");
	const [successMessage, setSuccessMessage] = useState("");

	const refreshBiometricStatus = useCallback(async () => {
		try {
			const [enabled, optedIn, credentials] = await Promise.all([
				biometricStorage.isEnabled(),
				biometricStorage.hasOptedIn(),
				biometricStorage.getCredentials(),
			]);

			setIsBiometricRegistered(Boolean((enabled || optedIn) && credentials));
		} finally {
			setIsLoading(false);
		}
	}, []);

	useFocusEffect(
		useCallback(() => {
			void refreshBiometricStatus();
		}, [refreshBiometricStatus]),
	);

	const registerOrReregisterBiometric = useCallback(async () => {
		if (isSubmitting || isLoading) {
			return;
		}

		setErrorMessage("");
		setSuccessMessage("");
		setIsSubmitting(true);

		try {
			const email = userStore.getState().email.trim().toLowerCase();
			const { email: sessionEmail, password: sessionPassword } =
				sessionCredentialsStore.getState();

			let currentPassword = "";

			if (sessionEmail === email && sessionPassword.length > 0) {
				currentPassword = sessionPassword;
			} else {
				const stored = await biometricStorage.getCredentials();
				if (
					stored &&
					stored.email.trim().toLowerCase() === email &&
					stored.password.length > 0
				) {
					currentPassword = stored.password;
				}
			}

			if (!email || !currentPassword) {
				setErrorMessage(
					"Não foi possível recuperar suas credenciais atuais. Saia e entre novamente para cadastrar a biometria.",
				);
				return;
			}

			const available = await canUseBiometrics();

			if (!available) {
				setErrorMessage(
					"Biometria indisponível neste dispositivo. Verifique se Face ID ou digital estão configurados.",
				);
				return;
			}

			const wasRegistered = isBiometricRegistered;
			const auth = await LocalAuthentication.authenticateAsync({
				promptMessage: wasRegistered
					? "Recadastrar login com biometria"
					: "Cadastrar login com biometria",
				fallbackLabel: "Cancelar",
				cancelLabel: "Cancelar",
				disableDeviceFallback: true,
			});

			if (!auth.success) {
				setErrorMessage("Não foi possível confirmar a biometria.");
				return;
			}

			await biometricStorage.wipeAll();
			await biometricStorage.saveCredentials(email, currentPassword);

			setIsBiometricRegistered(true);
			setSuccessMessage(
				wasRegistered
					? "Biometria recadastrada com sucesso."
					: "Biometria cadastrada com sucesso.",
			);
		} catch {
			await refreshBiometricStatus();
			setErrorMessage("Não foi possível salvar os dados da biometria.");
		} finally {
			setIsSubmitting(false);
		}
	}, [isBiometricRegistered, isLoading, isSubmitting, refreshBiometricStatus]);

	return {
		isLoading,
		isSubmitting,
		isBiometricRegistered,
		errorMessage,
		successMessage,
		registerOrReregisterBiometric,
	};
}
