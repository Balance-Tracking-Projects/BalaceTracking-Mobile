import { NETWORK_ERROR_CODES } from "@/global/types/networkErrorCodes";
import { getBackendErrorMessage, isRecord } from "@utils/requestError";

export const LOGIN_NETWORK_ERROR_MESSAGE = "Não há conexão com a internet";

export const LOGIN_UNAVAILABLE_ERROR_MESSAGE =
	"Não foi possível conectar ao servidor. Tente novamente.";

function readErrorMessage(error: unknown): string {
	if (!isRecord(error)) {
		return typeof error === "string" ? error : "";
	}

	const message = error.message;
	return typeof message === "string" ? message : "";
}

function readErrorCode(error: unknown): string | undefined {
	if (!isRecord(error)) {
		return undefined;
	}

	const code = error.code;
	return typeof code === "string" ? code : undefined;
}

function hasHttpResponse(error: unknown): boolean {
	if (!isRecord(error)) {
		return false;
	}

	return isRecord(error.response);
}

function isLoginNetworkFailure(error: unknown): boolean {
	if (!isRecord(error)) {
		return false;
	}

	if (hasHttpResponse(error)) {
		return false;
	}

	const code = readErrorCode(error);

	if (
		code &&
		NETWORK_ERROR_CODES.includes(code as (typeof NETWORK_ERROR_CODES)[number])
	) {
		return true;
	}

	const errorMessage = readErrorMessage(error).toLowerCase();

	return (
		errorMessage.includes("network error") ||
		errorMessage.includes("network request failed") ||
		errorMessage.includes("timeout") ||
		(errorMessage.includes("connection") &&
			(errorMessage.includes("refused") ||
				errorMessage.includes("failed") ||
				errorMessage.includes("reset") ||
				errorMessage.includes("timed out"))) ||
		errorMessage.includes("failed to fetch") ||
		errorMessage.includes("internet") ||
		errorMessage.includes("no internet")
	);
}

export function isTechnicalLoginParseError(message: string): boolean {
	const normalized = message.toLowerCase();

	return (
		normalized.includes("json parse") ||
		normalized.includes("unexpected character") ||
		normalized.includes("not valid json") ||
		normalized.includes("[object object]")
	);
}

export function resolveLoginErrorMessage(error: unknown): string {
	if (
		isLoginNetworkFailure(error) ||
		isTechnicalLoginParseError(readErrorMessage(error))
	) {
		return LOGIN_NETWORK_ERROR_MESSAGE;
	}

	const fromBackend = getBackendErrorMessage(error, "");

	if (fromBackend) {
		return fromBackend;
	}

	const message = readErrorMessage(error).trim();
	return message.length > 0 ? message : LOGIN_UNAVAILABLE_ERROR_MESSAGE;
}

export function isLoginInfraError(error: unknown): boolean {
	if (isLoginNetworkFailure(error)) {
		return true;
	}

	const message = readErrorMessage(error);

	if (isTechnicalLoginParseError(message)) {
		return true;
	}

	if (message === "Erro desconhecido" && !hasHttpResponse(error)) {
		return true;
	}

	return false;
}

export function shouldClearBiometricOnLoginError(error: unknown): boolean {
	return !isLoginInfraError(error);
}

export function safeParseAxiosRequestData(data: unknown): unknown {
	if (data == null) {
		return null;
	}

	if (typeof data === "object") {
		return data;
	}

	if (typeof data !== "string") {
		return null;
	}

	try {
		return JSON.parse(data);
	} catch {
		return null;
	}
}
