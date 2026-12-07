import { useCallback, useEffect, useState } from "react";

import { ApiError } from "@domain/auth";
import { setAccessToken } from "@services/api";
import { userService } from "@services/user.service";
import { loginStore } from "@store/loginStore";
import { pendingBiometricStore } from "@store/pendingBiometricStore";
import { sessionStore } from "@store/sessionStore";
import { tabPageStore } from "@store/tabPageStore";
import { userStore } from "@store/userStore";
import { isValidEmail } from "@utils/isValidEmail";
import { lastLoginEmailStorage } from "@utils/lastLoginEmailStorage";
import {
	ACCESS_CODE_LENGTH,
	MAX_RESET_EMAIL_LENGTH,
	sanitizeAccessCode,
} from "@utils/newPasswordValidation";
import { resolvePostAuthRouteAsync } from "@utils/postAuthNavigation";

export type ForgotPasswordStep = "requestCode" | "enterCode";

const RESEND_COOLDOWN_SECONDS = 60;

type UseForgotPasswordParams = {
	initialEmail?: string;
	onBackToLogin?: () => void;
};

export function useForgotPassword({
	initialEmail,
	onBackToLogin,
}: UseForgotPasswordParams = {}) {
	const [step, setStep] = useState<ForgotPasswordStep>("requestCode");
	const [email, setEmailState] = useState(() => {
		const fromParam = initialEmail?.trim().toLowerCase();
		if (fromParam) {
			return fromParam;
		}
		return loginStore.getState().email.trim().toLowerCase();
	});
	const [code, setCodeState] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [errorMessage, setErrorMessage] = useState("");
	const [feedbackMessage, setFeedbackMessage] = useState("");
	const [cooldownSeconds, setCooldownSeconds] = useState(0);

	useEffect(() => {
		if (email) {
			return;
		}

		let active = true;

		void lastLoginEmailStorage.get().then((savedEmail) => {
			if (active && savedEmail) {
				setEmailState((current) =>
					current ? current : savedEmail.trim().toLowerCase(),
				);
			}
		});

		return () => {
			active = false;
		};
	}, [email]);

	useEffect(() => {
		if (cooldownSeconds <= 0) {
			return;
		}

		const intervalId = setInterval(() => {
			setCooldownSeconds((current) => (current > 1 ? current - 1 : 0));
		}, 1000);

		return () => clearInterval(intervalId);
	}, [cooldownSeconds]);

	const setEmail = useCallback((value: string) => {
		setEmailState(value.toLowerCase());
		setErrorMessage("");
	}, []);

	const setCode = useCallback((value: string) => {
		setCodeState(sanitizeAccessCode(value));
		setErrorMessage("");
	}, []);

	const trimmedEmail = email.trim();
	const canRequestCode =
		isValidEmail(trimmedEmail) &&
		trimmedEmail.length <= MAX_RESET_EMAIL_LENGTH &&
		!isSubmitting;
	const canSubmitCode =
		isValidEmail(trimmedEmail) &&
		code.length === ACCESS_CODE_LENGTH &&
		!isSubmitting;

	const requestCode = useCallback(async () => {
		if (!canRequestCode) {
			return;
		}

		setErrorMessage("");
		setIsSubmitting(true);

		try {
			const result = await userService.requestPasswordReset(trimmedEmail);
			setFeedbackMessage(result.message);
			setErrorMessage("");
			setCooldownSeconds(RESEND_COOLDOWN_SECONDS);
			setStep("enterCode");
		} catch (error) {
			const status = error instanceof ApiError ? error.status : 0;
			setErrorMessage(
				error instanceof Error
					? error.message
					: "Não foi possível enviar o código de acesso.",
			);

			if (status === 429) {
				setCooldownSeconds((current) =>
					current === 0 ? RESEND_COOLDOWN_SECONDS : current,
				);
			}
		} finally {
			setIsSubmitting(false);
		}
	}, [canRequestCode, trimmedEmail]);

	const goToEnterCode = useCallback(() => {
		if (!isValidEmail(trimmedEmail) || isSubmitting) {
			return;
		}

		setErrorMessage("");
		setStep("enterCode");
	}, [isSubmitting, trimmedEmail]);

	const submitCode = useCallback(async () => {
		if (!canSubmitCode) {
			return;
		}

		setErrorMessage("");
		setIsSubmitting(true);

		try {
			const result = await userService.login({
				email: trimmedEmail,
				password: code,
			});

			setAccessToken(result.accessToken);
			userStore.getState().setUser(result.customer);
			await lastLoginEmailStorage.save(trimmedEmail);
			pendingBiometricStore.getState().clearPending();
			loginStore.getState().resetLogin();

			if (result.requiresPasswordChange) {
				sessionStore.getState().signIn("forceChangePassword");
				return;
			}

			const nextRoute = await resolvePostAuthRouteAsync({
				askBiometric: false,
				hasSalary: result.customer.hasSalary,
			});

			if (nextRoute === "appTabNavigator") {
				tabPageStore.getState().showPage("chat");
			}

			sessionStore.getState().signIn(nextRoute);
		} catch (error) {
			setErrorMessage(
				error instanceof Error
					? error.message
					: "Não foi possível entrar com o código.",
			);
		} finally {
			setIsSubmitting(false);
		}
	}, [canSubmitCode, code, trimmedEmail]);

	const goBack = useCallback(() => {
		if (isSubmitting) {
			return;
		}

		if (step === "enterCode") {
			setCodeState("");
			setErrorMessage("");
			setStep("requestCode");
			return;
		}

		onBackToLogin?.();
	}, [isSubmitting, onBackToLogin, step]);

	return {
		step,
		email,
		code,
		isSubmitting,
		errorMessage,
		feedbackMessage,
		cooldownSeconds,
		canRequestCode,
		canSubmitCode,
		setEmail,
		setCode,
		requestCode,
		goToEnterCode,
		submitCode,
		goBack,
	};
}
