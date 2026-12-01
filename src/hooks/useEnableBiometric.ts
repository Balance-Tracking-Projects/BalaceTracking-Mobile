import { useCallback, useState } from "react";

import { useBiometricAuth } from "@hooks/useBiometricAuth";
import { pendingBiometricStore } from "@store/pendingBiometricStore";
import { userStore } from "@store/userStore";
import { tabPageStore } from "@store/tabPageStore";
import { biometricStorage } from "@utils/biometricStorage";
import { resolveRouteAfterBiometricAsync } from "@utils/postAuthNavigation";
import type { AppInitialRoute } from "@store/sessionStore";

type UseEnableBiometricParams = {
	onComplete?: (nextRoute: AppInitialRoute) => void;
};

export function useEnableBiometric({
	onComplete,
}: UseEnableBiometricParams = {}) {
	const email = pendingBiometricStore((state) => state.email);
	const password = pendingBiometricStore((state) => state.password);
	const clearPending = pendingBiometricStore((state) => state.clearPending);
	const { confirmBiometric, saveBiometricCredentials } = useBiometricAuth();
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [errorMessage, setErrorMessage] = useState("");

	const finish = useCallback(async () => {
		clearPending();
		const nextRoute = await resolveRouteAfterBiometricAsync(
			userStore.getState().hasSalary,
		);
		if (nextRoute === "appTabNavigator") {
			tabPageStore.getState().showPage("chat");
		}
		onComplete?.(nextRoute);
	}, [clearPending, onComplete]);

	const enable = useCallback(async () => {
		if (isSubmitting || !email || !password) {
			setErrorMessage("Não foi possível ativar a biometria.");
			return;
		}

		setErrorMessage("");
		setIsSubmitting(true);

		try {
			const confirmed = await confirmBiometric();

			if (!confirmed) {
				setErrorMessage("Não foi possível confirmar a biometria.");
				return;
			}

			await saveBiometricCredentials(email, password);
			await finish();
		} catch {
			setErrorMessage("Não foi possível ativar a biometria.");
		} finally {
			setIsSubmitting(false);
		}
	}, [
		confirmBiometric,
		email,
		finish,
		isSubmitting,
		password,
		saveBiometricCredentials,
	]);

	const skip = useCallback(async () => {
		if (isSubmitting) {
			return;
		}

		await biometricStorage.declinePrompt();
		await finish();
	}, [finish, isSubmitting]);

	return {
		isSubmitting,
		errorMessage,
		enable,
		skip,
	};
}
