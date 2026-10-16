import { NETWORK_ERROR_CODES } from "@/global/types/networkErrorCodes";

export const NETWORK_ERROR_USER_MESSAGE = "Não há conexão com a internet";

type NetworkErrorLike = {
	response?: unknown;
	code?: string;
	message?: string;
};

function isNetworkErrorLike(error: unknown): error is NetworkErrorLike {
	return typeof error === "object" && error !== null;
}

export function isNetworkError(error: unknown): boolean {
	if (!isNetworkErrorLike(error)) {
		return false;
	}

	if (error.response) {
		return false;
	}

	if (
		error.code &&
		NETWORK_ERROR_CODES.includes(
			error.code as (typeof NETWORK_ERROR_CODES)[number],
		)
	) {
		return true;
	}

	const errorMessage = (error.message || "").toLowerCase();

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

export function handleNetworkError(error: unknown): boolean {
	if (!isNetworkError(error)) {
		return false;
	}

	if (isNetworkErrorLike(error)) {
		error.message = NETWORK_ERROR_USER_MESSAGE;
	}

	return true;
}
