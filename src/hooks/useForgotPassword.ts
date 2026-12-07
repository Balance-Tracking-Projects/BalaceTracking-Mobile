import { useCallback, useEffect, useState } from "react";

import type { DeviceSwapStatus } from "@components/DeviceSwapBanner";
import { ApiError } from "@domain/auth";
import { setAccessToken } from "@services/api";
import { userService } from "@services/user.service";
import { loginStore } from "@store/loginStore";
import { pendingBiometricStore } from "@store/pendingBiometricStore";
import { sessionStore } from "@store/sessionStore";
import { tabPageStore } from "@store/tabPageStore";
import { userStore } from "@store/userStore";
import { getDeviceId } from "@utils/deviceId";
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
	const [deviceSwapStatus, setDeviceSwapStatus] =
		useState<DeviceSwapStatus>("idle");
	const [deviceSwapFeedback, setDeviceSwapFeedback] = useState("");
	const [deviceSwapError, setDeviceSwapError] = useState("");

	const clearDeviceSwapState = useCallback(() => {
		setDeviceSwapStatus("idle");
		setDeviceSwapFeedback("");
		setDeviceSwapError("");
	}, []);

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

	const setEmail = useCallback(
		(value: string) => {
			setEmailState(value.toLowerCase());
			setErrorMessage("");
			clearDeviceSwapState();
		},
		[clearDeviceSwapState],
	);

	const setCode = useCallback(
		(value: string) => {
			setCodeState(sanitizeAccessCode(value));
			setErrorMessage("");
			clearDeviceSwapState();
		},
		[clearDeviceSwapState],
	);

	const trimmedEmail = email.trim();
	const canRequestCode =
		isValidEmail(trimmedEmail) &&
		trimmedEmail.length <= MAX_RESET_EMAIL_LENGTH &&
		!isSubmitting;
	const canSubmitCode =
		isValidEmail(trimmedEmail) &&
		code.length === ACCESS_CODE_LENGTH &&
		!isSubmitting &&
		deviceSwapStatus !== "requesting";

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
		clearDeviceSwapState();
		setStep("enterCode");
	}, [clearDeviceSwapState, isSubmitting, trimmedEmail]);

	const submitCode = useCallback(async () => {
		if (!canSubmitCode) {
			return;
		}

		clearDeviceSwapState();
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
			if (error instanceof ApiError && error.status === 403) {
				setErrorMessage("");
				setDeviceSwapError("");
				setDeviceSwapFeedback("");
				setDeviceSwapStatus("unauthorized");
				return;
			}

			setErrorMessage(
				error instanceof Error
					? error.message
					: "Não foi possível entrar com o código.",
			);
		} finally {
			setIsSubmitting(false);
		}
	}, [canSubmitCode, clearDeviceSwapState, code, trimmedEmail]);

	const requestDeviceSwap = useCallback(async () => {
		if (deviceSwapStatus === "requesting") {
			return;
		}

		if (!isValidEmail(trimmedEmail) || code.length !== ACCESS_CODE_LENGTH) {
			setDeviceSwapError(
				"Informe o e-mail e o código de 6 dígitos para solicitar a troca de dispositivo.",
			);
			return;
		}

		setDeviceSwapStatus("requesting");
		setDeviceSwapError("");
		setDeviceSwapFeedback("");

		try {
			const deviceId = await getDeviceId();
			await userService.requestDeviceSwap({
				email: trimmedEmail,
				password: code,
				deviceId,
			});

			setDeviceSwapStatus("requested");
			setDeviceSwapFeedback(
				"Solicitação enviada com sucesso! Acesse o aplicativo no dispositivo atualmente autorizado em Conta > Perfil > Dispositivos para aprovar a troca.",
			);
		} catch (error) {
			if (error instanceof ApiError && error.status === 409) {
				const msg = error.message.toLowerCase();
				if (
					msg.includes("já autorizado") ||
					msg.includes("ja autorizado")
				) {
					setDeviceSwapStatus("alreadyAuthorized");
					setDeviceSwapFeedback(
						"Este dispositivo já está autorizado para esta conta. Tente fazer login novamente.",
					);
					return;
				}

				setDeviceSwapStatus("unauthorized");
				setDeviceSwapError(error.message);
				return;
			}

			if (error instanceof ApiError && error.status === 401) {
				clearDeviceSwapState();
				setErrorMessage(error.message || "Credenciais inválidas.");
				return;
			}

			setDeviceSwapStatus("unauthorized");
			setDeviceSwapError(
				error instanceof Error
					? error.message
					: "Não foi possível solicitar a troca de dispositivo.",
			);
		}
	}, [clearDeviceSwapState, code, deviceSwapStatus, trimmedEmail]);

	const goBack = useCallback(() => {
		if (isSubmitting) {
			return;
		}

		if (step === "enterCode") {
			setCodeState("");
			setErrorMessage("");
			clearDeviceSwapState();
			setStep("requestCode");
			return;
		}

		onBackToLogin?.();
	}, [clearDeviceSwapState, isSubmitting, onBackToLogin, step]);

	return {
		step,
		email,
		code,
		isSubmitting,
		errorMessage,
		feedbackMessage,
		cooldownSeconds,
		deviceSwapStatus,
		deviceSwapFeedback,
		deviceSwapError,
		canRequestCode,
		canSubmitCode,
		setEmail,
		setCode,
		requestCode,
		goToEnterCode,
		submitCode,
		requestDeviceSwap,
		goBack,
	};
}
