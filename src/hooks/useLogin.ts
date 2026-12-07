import { useCallback, useEffect, useRef, useState } from "react";

import { ApiError } from "@domain/auth";
import { useBiometricAuth } from "@hooks/useBiometricAuth";
import { setAccessToken } from "@services/api";
import { userService } from "@services/user.service";
import { loginStore } from "@store/loginStore";
import { pendingBiometricStore } from "@store/pendingBiometricStore";
import { sessionCredentialsStore } from "@store/sessionCredentialsStore";
import { sessionStore } from "@store/sessionStore";
import { tabPageStore } from "@store/tabPageStore";
import { userStore } from "@store/userStore";
import { biometricStorage } from "@utils/biometricStorage";
import { lastLoginEmailStorage } from "@utils/lastLoginEmailStorage";
import { isValidEmail } from "@utils/isValidEmail";
import { shouldClearBiometricOnLoginError } from "@utils/loginErrorPolicy";
import { resolvePostAuthRouteAsync } from "@utils/postAuthNavigation";

const BIOMETRIC_DELAY_MS = 500;

type UseLoginOptions = {
	onUnauthorizedDevice?: (credentials: {
		email: string;
		password: string;
	}) => void;
};

export function useLogin(options?: UseLoginOptions) {
	const onUnauthorizedDeviceRef = useRef(options?.onUnauthorizedDevice);
	onUnauthorizedDeviceRef.current = options?.onUnauthorizedDevice;
	const email = loginStore((state) => state.email);
	const password = loginStore((state) => state.password);
	const isSubmitting = loginStore((state) => state.isSubmitting);
	const errorMessage = loginStore((state) => state.errorMessage);
	const setEmail = loginStore((state) => state.setEmail);
	const setPassword = loginStore((state) => state.setPassword);
	const setIsSubmitting = loginStore((state) => state.setIsSubmitting);
	const setErrorMessage = loginStore((state) => state.setErrorMessage);
	const resetLogin = loginStore((state) => state.resetLogin);

	const {
		isReady: isBiometricReady,
		isBiometricEnabled,
		authenticateWithBiometricResult,
		clearBiometricData,
	} = useBiometricAuth();

	const [preferPasswordForm, setPreferPasswordForm] = useState(
		() => loginStore.getState().skipBiometricPrompt,
	);
	const biometricRequestedRef = useRef(
		loginStore.getState().skipBiometricPrompt,
	);
	const biometricCancelledRef = useRef(
		loginStore.getState().skipBiometricPrompt,
	);
	const skipBiometricPrompt = loginStore(
		(state) => state.skipBiometricPrompt,
	);

	const showLoginForm =
		isBiometricReady && (!isBiometricEnabled || preferPasswordForm);

	const canSubmit = isValidEmail(email) && password.length > 0 && !isSubmitting;

	useEffect(() => {
		if (!skipBiometricPrompt) {
			return;
		}

		setPreferPasswordForm(true);
		biometricCancelledRef.current = true;
		biometricRequestedRef.current = true;
		loginStore.getState().setSkipBiometricPrompt(false);
	}, [skipBiometricPrompt]);

	useEffect(() => {
		if (!showLoginForm) {
			return;
		}

		const loadLastEmail = async () => {
			const savedEmail = await lastLoginEmailStorage.get();

			if (savedEmail && !loginStore.getState().email) {
				setEmail(savedEmail);
			}
		};

		void loadLastEmail();
	}, [setEmail, showLoginForm]);

	const submitLogin = useCallback(
		async (
			loginEmail: string,
			loginPassword: string,
			source: "password" | "biometric",
		) => {
			setErrorMessage("");
			setIsSubmitting(true);

			try {
				const result = await userService.login({
					email: loginEmail.trim(),
					password: loginPassword,
				});
				setAccessToken(result.accessToken);
				userStore.getState().setUser(result.customer);
				await lastLoginEmailStorage.save(loginEmail.trim());
				biometricRequestedRef.current = true;
				biometricCancelledRef.current = true;

				if (result.requiresPasswordChange) {
					pendingBiometricStore.getState().clearPending();
					sessionCredentialsStore.getState().clear();
					resetLogin();
					sessionStore.getState().signIn("forceChangePassword");
					return;
				}

				sessionCredentialsStore
					.getState()
					.setCredentials(loginEmail, loginPassword);

				const shouldAskBiometric =
					source === "password" &&
					(await biometricStorage.shouldAskToEnable());

				pendingBiometricStore.getState().clearPending();

				if (shouldAskBiometric) {
					pendingBiometricStore
						.getState()
						.setPending(loginEmail.trim(), loginPassword);
				}

				const nextRoute = await resolvePostAuthRouteAsync({
					askBiometric: shouldAskBiometric,
					hasSalary: result.customer.hasSalary,
				});

				if (nextRoute === "appTabNavigator") {
					tabPageStore.getState().showPage("chat");
				}

				resetLogin();
				sessionStore.getState().signIn(nextRoute);
			} catch (error) {
				if (shouldClearBiometricOnLoginError(error)) {
					await clearBiometricData();
				}

				if (error instanceof ApiError && error.status === 403) {
					const trimmedEmail = loginEmail.trim();
					if (source === "biometric") {
						setEmail(trimmedEmail);
						setPreferPasswordForm(true);
					}

					setErrorMessage("");
					onUnauthorizedDeviceRef.current?.({
						email: trimmedEmail,
						password: loginPassword,
					});
					return;
				}

				const message =
					error instanceof Error
						? error.message
						: "Não foi possível entrar.";
				setErrorMessage(message);
			} finally {
				setIsSubmitting(false);
			}
		},
		[
			clearBiometricData,
			resetLogin,
			setEmail,
			setErrorMessage,
			setIsSubmitting,
		],
	);

	const submit = useCallback(async () => {
		if (!canSubmit) {
			return;
		}

		await submitLogin(email, password, "password");
	}, [canSubmit, email, password, submitLogin]);

	const performBiometricLogin = useCallback(async () => {
		if (!isBiometricEnabled) {
			return false;
		}

		biometricRequestedRef.current = true;
		const { credentials } = await authenticateWithBiometricResult();

		if (!credentials) {
			biometricCancelledRef.current = true;
			biometricRequestedRef.current = false;
			setPreferPasswordForm(true);
			return false;
		}

		await submitLogin(credentials.email, credentials.password, "biometric");
		return true;
	}, [
		authenticateWithBiometricResult,
		isBiometricEnabled,
		submitLogin,
	]);

	useEffect(() => {
		if (
			!isBiometricReady ||
			!isBiometricEnabled ||
			preferPasswordForm ||
			isSubmitting ||
			biometricRequestedRef.current ||
			biometricCancelledRef.current
		) {
			return;
		}

		biometricRequestedRef.current = true;
		const timeoutId = setTimeout(() => {
			void performBiometricLogin();
		}, BIOMETRIC_DELAY_MS);

		return () => clearTimeout(timeoutId);
	}, [
		isBiometricEnabled,
		isBiometricReady,
		isSubmitting,
		performBiometricLogin,
		preferPasswordForm,
	]);

	return {
		email,
		password,
		isSubmitting,
		errorMessage,
		canSubmit,
		isBiometricReady,
		isBiometricEnabled,
		showLoginForm,
		setEmail,
		setPassword,
		submit,
		performBiometricLogin,
	};
}
