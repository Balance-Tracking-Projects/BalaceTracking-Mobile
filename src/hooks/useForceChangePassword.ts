import { useCallback, useMemo, useState } from "react";

import { userService } from "@services/user.service";
import { pendingBiometricStore } from "@store/pendingBiometricStore";
import { sessionCredentialsStore } from "@store/sessionCredentialsStore";
import { sessionStore, type AppInitialRoute } from "@store/sessionStore";
import { tabPageStore } from "@store/tabPageStore";
import { userStore } from "@store/userStore";
import { canUseBiometrics } from "@utils/biometricAvailability";
import { biometricStorage } from "@utils/biometricStorage";
import { validateNewPasswordChange } from "@utils/newPasswordValidation";
import { resolvePostAuthRouteAsync } from "@utils/postAuthNavigation";

type UseForceChangePasswordParams = {
	onComplete: (nextRoute: AppInitialRoute) => void;
};

export function useForceChangePassword({
	onComplete,
}: UseForceChangePasswordParams) {
	const [newPassword, setNewPasswordState] = useState("");
	const [confirmPassword, setConfirmPasswordState] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [errorMessage, setErrorMessage] = useState("");

	const validation = useMemo(
		() => validateNewPasswordChange(newPassword, confirmPassword),
		[confirmPassword, newPassword],
	);

	const canSubmit = validation.isValid && !isSubmitting;

	const setNewPassword = useCallback((value: string) => {
		setNewPasswordState(value);
		setErrorMessage("");
	}, []);

	const setConfirmPassword = useCallback((value: string) => {
		setConfirmPasswordState(value);
		setErrorMessage("");
	}, []);

	const submit = useCallback(async () => {
		if (!canSubmit) {
			return;
		}

		setErrorMessage("");
		setIsSubmitting(true);

		try {
			await userService.changePassword(newPassword);
			sessionStore.getState().clearRequiresPasswordChange();

			const email = userStore.getState().email.trim().toLowerCase();

			if (email) {
				sessionCredentialsStore.getState().setCredentials(email, newPassword);
			}

			const [hasOptedIn, stored] = await Promise.all([
				biometricStorage.hasOptedIn(),
				biometricStorage.getCredentials(),
			]);

			let shouldAskBiometric = false;

			if (
				hasOptedIn &&
				stored &&
				stored.email.trim().toLowerCase() === email
			) {
				const outcome = await biometricStorage.syncPasswordAfterChange(
					email,
					newPassword,
				);

				if (outcome === "cleared") {
					shouldAskBiometric =
						(await canUseBiometrics()) &&
						(await biometricStorage.shouldAskToEnable());
				}
			} else {
				if (hasOptedIn) {
					await biometricStorage.clear();
				}

				shouldAskBiometric = await biometricStorage.shouldAskToEnable();
			}

			pendingBiometricStore.getState().clearPending();

			if (shouldAskBiometric && email) {
				pendingBiometricStore.getState().setPending(email, newPassword);
			}

			const nextRoute = await resolvePostAuthRouteAsync({
				askBiometric: shouldAskBiometric,
				hasSalary: userStore.getState().hasSalary,
			});

			if (nextRoute === "appTabNavigator") {
				tabPageStore.getState().showPage("chat");
			}

			onComplete(nextRoute);
		} catch (error) {
			setErrorMessage(
				error instanceof Error
					? error.message
					: "Não foi possível alterar a senha.",
			);
		} finally {
			setIsSubmitting(false);
		}
	}, [canSubmit, newPassword, onComplete]);

	const signOut = useCallback(() => {
		if (isSubmitting) {
			return;
		}
		sessionStore.getState().signOut();
	}, [isSubmitting]);

	return {
		newPassword,
		confirmPassword,
		isSubmitting,
		errorMessage,
		validation,
		canSubmit,
		setNewPassword,
		setConfirmPassword,
		submit,
		signOut,
	};
}
