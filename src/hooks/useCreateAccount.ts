import { useCallback, useRef } from "react";

import { userService } from "@services/user.service";
import { loginStore } from "@store/loginStore";
import { openAccountStore } from "@store/openAccountStore";
import {
	CREATE_ACCOUNT_STEPS,
	type CreateAccountStep,
} from "@store/types/TCreateAccount";
import { isValidFullName } from "@utils/createAccountValidation";
import { isValidEmail } from "@utils/isValidEmail";
import { getPasswordRules, isValidPassword } from "@utils/passwordRules";
import { userStore } from "@store/userStore";

const LAST_STEP_INDEX = CREATE_ACCOUNT_STEPS.length - 1;
const REGISTER_FALLBACK_ERROR = "Não foi possível criar a conta.";
const PASSWORD_MISMATCH_ERROR = "As senhas não coincidem.";

function isCurrentStepValid(
	step: CreateAccountStep,
	values: {
		firstName: string;
		email: string;
		password: string;
		confirmPassword: string;
	},
): boolean {
	if (step === "fullName") {
		return isValidFullName(values.firstName);
	}

	if (step === "email") {
		return isValidEmail(values.email);
	}

	if (step === "password") {
		return isValidPassword(values.password);
	}

	// Confirmação: só exige texto; igualdade é checada ao pressionar Continuar.
	return values.confirmPassword.length > 0;
}

type UseCreateAccountParams = {
	onBackPress?: () => void;
};

export function useCreateAccount({
	onBackPress,
}: UseCreateAccountParams = {}) {
	const fullName = openAccountStore((state) => state.fullName);
	const firstName = openAccountStore((state) => state.firstName);
	const lastName = openAccountStore((state) => state.lastName);
	const email = openAccountStore((state) => state.email);
	const password = openAccountStore((state) => state.password);
	const confirmPassword = openAccountStore((state) => state.confirmPassword);
	const stepIndex = openAccountStore((state) => state.stepIndex);
	const isSubmitting = openAccountStore((state) => state.isSubmitting);
	const errorMessage = openAccountStore((state) => state.errorMessage);
	const resultStatus = openAccountStore((state) => state.resultStatus);
	const resultMessage = openAccountStore((state) => state.resultMessage);
	const setFullName = openAccountStore((state) => state.setFullName);
	const setEmail = openAccountStore((state) => state.setEmail);
	const setPassword = openAccountStore((state) => state.setPassword);
	const setConfirmPassword = openAccountStore(
		(state) => state.setConfirmPassword,
	);
	const setStepIndex = openAccountStore((state) => state.setStepIndex);
	const setIsSubmitting = openAccountStore((state) => state.setIsSubmitting);
	const setErrorMessage = openAccountStore((state) => state.setErrorMessage);
	const setRegisterResult = openAccountStore(
		(state) => state.setRegisterResult,
	);
	const resetCreateAccount = openAccountStore(
		(state) => state.resetCreateAccount,
	);
	const registerStartedRef = useRef(false);

	const step = CREATE_ACCOUNT_STEPS[stepIndex] ?? CREATE_ACCOUNT_STEPS[0];
	const isLastStep = stepIndex >= LAST_STEP_INDEX;
	const hasResult = resultStatus !== "idle";
	const passwordRules = getPasswordRules(password);
	const canContinue = isCurrentStepValid(step, {
		firstName,
		email,
		password,
		confirmPassword,
	});

	const beginProcessing = useCallback(() => {
		if (isSubmitting || hasResult) {
			return;
		}

		registerStartedRef.current = false;
		setErrorMessage("");
		setIsSubmitting(true);
	}, [hasResult, isSubmitting, setErrorMessage, setIsSubmitting]);

	const submitRegister = useCallback(async () => {
		if (registerStartedRef.current) {
			return;
		}

		registerStartedRef.current = true;

		try {
			const trimmedLastName = lastName.trim();
			const result = await userService.register({
				firstName: firstName.trim(),
				...(trimmedLastName ? { lastName: trimmedLastName } : {}),
				email: email.trim(),
				password,
			});
			userStore.getState().setFirstName(firstName.trim());
			setRegisterResult("success", result.message);
		} catch (error) {
			const message =
				error instanceof Error
					? error.message
					: REGISTER_FALLBACK_ERROR;
			setRegisterResult("error", message);
		} finally {
			setIsSubmitting(false);
			registerStartedRef.current = false;
		}
	}, [
		email,
		firstName,
		lastName,
		password,
		setIsSubmitting,
		setRegisterResult,
	]);

	const goNext = useCallback(() => {
		if (!canContinue || isSubmitting || hasResult) {
			return;
		}

		if (isLastStep) {
			if (confirmPassword !== password) {
				setErrorMessage(PASSWORD_MISMATCH_ERROR);
				return;
			}

			beginProcessing();
			return;
		}

		setStepIndex(stepIndex + 1);
	}, [
		beginProcessing,
		canContinue,
		confirmPassword,
		hasResult,
		isLastStep,
		isSubmitting,
		password,
		setErrorMessage,
		setStepIndex,
		stepIndex,
	]);

	const goBack = useCallback(() => {
		if (isSubmitting) {
			return;
		}

		if (hasResult || stepIndex === 0) {
			if (stepIndex === 0 && !hasResult) {
				loginStore.getState().setSkipBiometricPrompt(true);
			}
			resetCreateAccount();
			onBackPress?.();
			return;
		}

		setStepIndex(stepIndex - 1);
	}, [
		hasResult,
		isSubmitting,
		onBackPress,
		resetCreateAccount,
		setStepIndex,
		stepIndex,
	]);

	const goToLogin = useCallback(() => {
		if (isSubmitting) {
			return;
		}

		loginStore.getState().setSkipBiometricPrompt(true);
		resetCreateAccount();
		onBackPress?.();
	}, [isSubmitting, onBackPress, resetCreateAccount]);

	return {
		fullName,
		email,
		password,
		confirmPassword,
		step,
		stepIndex,
		stepCount: CREATE_ACCOUNT_STEPS.length,
		isSubmitting,
		errorMessage,
		resultStatus,
		resultMessage,
		hasResult,
		canContinue,
		passwordRules,
		setFullName,
		setEmail,
		setPassword,
		setConfirmPassword,
		goNext,
		goBack,
		goToLogin,
		submitRegister,
	};
}
