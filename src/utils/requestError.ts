export type ApiErrorData = {
	code?: string;
	status?: string;
	error?: string;
	message?: string;
	mensagem?: string;
	data?: {
		message?: string;
	};
};

export type ApiErrorShape = {
	message: string;
	code?: string;
	response?: {
		status?: number;
		data?: ApiErrorData | ApiErrorData[];
		mensagem?: string;
	};
	config?: {
		data?: string;
		baseURL?: string;
		url?: string;
	};
};

export function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(
	record: Record<string, unknown>,
	key: string,
): string | undefined {
	const value = record[key];
	return typeof value === "string" ? value : undefined;
}

function readNumber(
	record: Record<string, unknown>,
	key: string,
): number | undefined {
	const value = record[key];
	return typeof value === "number" ? value : undefined;
}

function toApiErrorData(value: unknown): ApiErrorData | undefined {
	if (!isRecord(value)) {
		return undefined;
	}

	const nestedData = isRecord(value.data) ? value.data : undefined;
	const numericCode = readNumber(value, "code");

	return {
		code:
			readString(value, "code") ??
			(numericCode !== undefined ? String(numericCode) : undefined),
		status: readString(value, "status"),
		error: readString(value, "error"),
		message: readString(value, "message"),
		mensagem: readString(value, "mensagem"),
		data: nestedData
			? {
					message: readString(nestedData, "message"),
				}
			: undefined,
	};
}

export function toApiError(error: unknown): ApiErrorShape {
	if (!isRecord(error)) {
		return { message: "Erro desconhecido" };
	}

	const response = isRecord(error.response) ? error.response : undefined;
	const config = isRecord(error.config) ? error.config : undefined;
	const responseData = response?.data;
	const data = Array.isArray(responseData)
		? responseData
				.map(toApiErrorData)
				.filter((item): item is ApiErrorData => item !== undefined)
		: toApiErrorData(responseData);

	return {
		message: readString(error, "message") ?? "Erro desconhecido",
		code: readString(error, "code"),
		response: response
			? {
					status: readNumber(response, "status"),
					data,
					mensagem: readString(response, "mensagem"),
				}
			: undefined,
		config: config
			? {
					data: readString(config, "data"),
					baseURL: readString(config, "baseURL"),
					url: readString(config, "url"),
				}
			: undefined,
	};
}

export function isUserFacingBackendMessage(message: string): boolean {
	const trimmed = message.trim();

	if (!trimmed || trimmed === "Erro desconhecido") {
		return false;
	}

	if (trimmed.length > 300) {
		return false;
	}

	const technicalLeakPattern =
		/(?:\bat\s+\S+|\/node_modules\/|\/src\/|\.tsx?:\d+|Request failed with status code|Network Error|ECONN(?:REFUSED|RESET|ABORTED)?|ETIMEDOUT|ENOTFOUND|socket hang up)/i;

	return !technicalLeakPattern.test(trimmed);
}

export function getBackendErrorMessage(
	error: unknown,
	fallback: string,
): string {
	const apiError = toApiError(error);
	const data = apiError.response?.data;

	if (Array.isArray(data)) {
		const fromList = data[0]?.mensagem ?? data[0]?.message ?? data[0]?.error;

		if (fromList && isUserFacingBackendMessage(fromList)) {
			return fromList;
		}
	} else {
		const fromData =
			data?.data?.message ??
			data?.message ??
			data?.error ??
			data?.mensagem ??
			apiError.response?.mensagem;

		if (fromData && isUserFacingBackendMessage(fromData)) {
			return fromData;
		}
	}

	return fallback;
}

export function getBackendMessage(
	payload: unknown,
	fallback: string,
): string {
	if (typeof payload === "string" && isUserFacingBackendMessage(payload)) {
		return payload;
	}

	if (!isRecord(payload)) {
		return fallback;
	}

	const nestedData = isRecord(payload.data) ? payload.data : undefined;
	const nestedContent = isRecord(payload.content)
		? payload.content
		: undefined;
	const message =
		readString(payload, "message") ??
		readString(payload, "mensagem") ??
		(nestedContent ? readString(nestedContent, "message") : undefined) ??
		(nestedData ? readString(nestedData, "message") : undefined);

	if (message && isUserFacingBackendMessage(message)) {
		return message;
	}

	return fallback;
}

export function getApiErrorCode(error: unknown): string | undefined {
	const apiError = toApiError(error);
	const data = apiError.response?.data;

	return Array.isArray(data) ? data[0]?.code : data?.code;
}
