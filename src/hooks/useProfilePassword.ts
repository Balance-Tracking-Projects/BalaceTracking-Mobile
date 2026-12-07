import { useCallback, useMemo, useState } from "react";

import { userService } from "@services/user.service";
import { sessionCredentialsStore } from "@store/sessionCredentialsStore";
import { userStore } from "@store/userStore";
import { biometricStorage } from "@utils/biometricStorage";
import { validateNewPasswordChange } from "@utils/newPasswordValidation";

export function useProfilePassword() {
	const name = userStore((state) => state.name);
	const firstName = userStore((state) => state.firstName);
	const email = userStore((state) => state.email);

	const displayName = name.trim() || firstName.trim() || "—";

	const [newPassword, setNewPasswordState] = useState("");
	const [confirmPassword, setConfirmPasswordState] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [errorMessage, setErrorMessage] = useState("");
	const [successMessage, setSuccessMessage] = useState("");

	const validation = useMemo(
		() => validateNewPasswordChange(newPassword, confirmPassword),
		[confirmPassword, newPassword],
	);

	const canSubmit = validation.isValid && !isSubmitting;

	const setNewPassword = useCallback((value: string) => {
		setNewPasswordState(value);
		setErrorMessage("");
		setSuccessMessage("");
	}, []);

	const setConfirmPassword = useCallback((value: string) => {
		setConfirmPasswordState(value);
		setErrorMessage("");
		setSuccessMessage("");
	}, []);

	const submit = useCallback(async () => {
		if (!canSubmit) {
			return;
		}

		setErrorMessage("");
		setSuccessMessage("");
		setIsSubmitting(true);

		try {
			const result = await userService.changePassword(newPassword);

			if (email.trim()) {
				sessionCredentialsStore.getState().setCredentials(email, newPassword);
			}

			const biometricOutcome = await biometricStorage.syncPasswordAfterChange(
				email,
				newPassword,
			);

			setNewPasswordState("");
			setConfirmPasswordState("");
			setErrorMessage("");

			if (biometricOutcome === "updated") {
				setSuccessMessage(
					`${result.message} Sua biometria foi atualizada automaticamente.`,
				);
			} else if (biometricOutcome === "cleared") {
				setSuccessMessage(
					`${result.message} A biometria salva foi limpa e poderá ser reativada no próximo login.`,
				);
			} else {
				setSuccessMessage(result.message);
			}
		} catch (error) {
			setSuccessMessage("");
			setErrorMessage(
				error instanceof Error
					? error.message
					: "Não foi possível alterar a senha.",
			);
		} finally {
			setIsSubmitting(false);
		}
	}, [canSubmit, email, newPassword]);

	return {
		displayName,
		email,
		newPassword,
		confirmPassword,
		isSubmitting,
		errorMessage,
		successMessage,
		validation,
		canSubmit,
		setNewPassword,
		setConfirmPassword,
		submit,
	};
}
