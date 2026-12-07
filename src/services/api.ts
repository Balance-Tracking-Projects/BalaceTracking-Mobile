import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

import { EnvConfig } from "@config/env.config";
import { firebaseErrorMessageStore } from "@store/firebaseErrorMessageStore";
import {
	applySessionExpiredErrorMessage,
	handleHttpError,
} from "@utils/handleHttpError";
import { getDeviceId } from "@utils/deviceId";
import { maskSensitive } from "@utils/maskSensitive";
import { handleNetworkError } from "@utils/networkErrorHandler";
import { getBackendErrorMessage } from "@utils/requestError";
import { safeParseAxiosRequestData } from "@utils/loginErrorPolicy";

const DEVICE_ID_HEADER = "device_id";
const REQUEST_TIMEOUT_MS = 15_000;

const STATUS_MESSAGES: Record<number, string> = {
	400: "Requisição inválida",
	401: "Não autorizado",
	403: "Acesso Negado",
	404: "URL não encontrada",
	405: "Método não permitido",
	409: "Não foi possível criar a conta.",
	429: "Aguarde antes de solicitar um novo código de acesso.",
	500: "Erro interno do servidor",
	503: "Serviço indisponível",
};

const normalizedBaseUrl = EnvConfig.BASE_URL.replace(/\/+$/, "");

export const apiConfig = axios.create({
	baseURL: normalizedBaseUrl,
	timeout: REQUEST_TIMEOUT_MS,
	headers: {
		"Content-Type": "application/json",
		Accept: "application/json",
		"ngrok-skip-browser-warning": "true",
	},
});

export function setApiBaseUrl(newBaseUrl: string) {
	apiConfig.defaults.baseURL = newBaseUrl.replace(/\/+$/, "");
}

export function setAccessToken(accessToken: string | null) {
	if (accessToken) {
		apiConfig.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
		return;
	}

	delete apiConfig.defaults.headers.common.Authorization;
}

function isPublicAuthEndpoint(config?: InternalAxiosRequestConfig): boolean {
	const url = config?.url;
	if (!url) {
		return false;
	}

	if (
		url.includes("/auth/login") ||
		url.includes("/auth/register") ||
		url.includes("/auth/password-reset")
	) {
		return true;
	}

	const method = (config?.method ?? "").toLowerCase();
	const normalizedPath = url.split("?")[0].replace(/\/+$/, "");

	return method === "post" && normalizedPath.endsWith("/customer/device");
}

function requestUrl(error: AxiosError): string {
	const baseURL = error.config?.baseURL ?? "";
	const path = error.config?.url ?? "";
	return `${baseURL}${path}`;
}

function fallbackMessage(status?: number): string {
	if (status && STATUS_MESSAGES[status]) {
		return STATUS_MESSAGES[status];
	}

	return "Erro desconhecido";
}

apiConfig.interceptors.request.use(
	async (config: InternalAxiosRequestConfig) => {
		config.headers.set(DEVICE_ID_HEADER, await getDeviceId());
		config.headers.set("ngrok-skip-browser-warning", "true");

		const parsed = safeParseAxiosRequestData(config.data);

		firebaseErrorMessageStore.getState().setFirebaseErrorMessage({
			requestData: parsed ? maskSensitive(parsed) : undefined,
			requestMethod: config.method,
			baseURL: `${config.baseURL ?? ""}${config.url ?? ""}`,
		});

		return config;
	},
	(error: AxiosError) => Promise.reject(error),
);

apiConfig.interceptors.response.use(
	(response) => response,
	(error: AxiosError) => {
		if (__DEV__) {
			console.log("[RESPONSE ERROR]", {
				url: requestUrl(error),
				status: error.response?.status,
			});
		}

		if (handleNetworkError(error)) {
			firebaseErrorMessageStore.getState().setFirebaseErrorMessage({
				status: error.response?.status,
				errorMessage: error.message,
				baseURL: requestUrl(error),
			});
			return Promise.reject(error);
		}

		const status = error.response?.status;
		const apiMessage = getBackendErrorMessage(error, "");
		const url = requestUrl(error);

		if (
			!isPublicAuthEndpoint(error.config) &&
			handleHttpError({ status, message: apiMessage })
		) {
			applySessionExpiredErrorMessage(
				error,
				apiMessage.length > 0 ? apiMessage : undefined,
			);
			firebaseErrorMessageStore.getState().setFirebaseErrorMessage({
				status,
				errorMessage: error.message,
				baseURL: url,
			});
			return Promise.reject(error);
		}

		error.message =
			apiMessage.length > 0 ? apiMessage : fallbackMessage(status);

		firebaseErrorMessageStore.getState().setFirebaseErrorMessage({
			status,
			errorMessage: error.message,
			baseURL: url,
		});

		return Promise.reject(error);
	},
);

export async function getJson<T>(path: string, accessToken: string): Promise<T> {
	const response = await apiConfig.get<T>(path, {
		headers: {
			Authorization: `Bearer ${accessToken}`,
		},
	});

	return response.data;
}
