import { captureAndRecordError } from "@sdks/sdkHub";
import { apiConfig } from "@services/api";
import { firebaseErrorMessageStore } from "@store/firebaseErrorMessageStore";
import { maskSensitive } from "@utils/maskSensitive";
import {
	getApiErrorCode,
	getBackendMessage,
	isRecord,
	toApiError,
} from "@utils/requestError";
import {
	resolveLoginErrorMessage,
	safeParseAxiosRequestData,
} from "@utils/loginErrorPolicy";

import {
	ApiError,
	type AuthTokens,
	type CreateFinancialData,
	type Customer,
	type CustomerFinancial,
	type FinancialData,
	type CustomerBudget,
	type FinancialResult,
	type LoginCredentials,
	type LoginResult,
	type RegisterCredentials,
	type RegisterResult,
	type SaveBudgetInput,
	type UpdateFinancialData,
} from "@domain/auth";

const AUTH_REGISTER_PATH = "/auth/register";
const AUTH_LOGIN_PATH = "/auth/login";
const CUSTOMER_FINANCIAL_PATH = "/customer/financial";
const CUSTOMER_BUDGET_PATH = "/customer/budget";
const DEFAULT_TOKEN_TYPE = "Bearer";

function asString(value: unknown): string | undefined {
	return typeof value === "string" && value.length > 0 ? value : undefined;
}

function asNumber(value: unknown): number | undefined {
	return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function parseCustomer(value: unknown): Customer | undefined {
	if (!isRecord(value)) {
		return undefined;
	}

	const id = asString(value.id);
	const name = asString(value.name);
	const email = asString(value.email);

	if (!id || !name || !email) {
		return undefined;
	}

	return {
		id,
		name,
		email,
		hasSalary:
			typeof value.hasSalary === "boolean" ? value.hasSalary : undefined,
		salary: asNumber(value.salary),
		balance: asNumber(value.balance),
	};
}

function parseAuthTokens(payload: unknown): AuthTokens {
	if (typeof payload === "string" && payload.length > 0) {
		return {
			accessToken: payload,
			tokenType: DEFAULT_TOKEN_TYPE,
		};
	}

	if (!isRecord(payload)) {
		throw new ApiError(0, "Resposta de login inválida.");
	}

	const content = isRecord(payload.content) ? payload.content : payload;
	const accessToken =
		asString(content.accessToken) ??
		asString(content.access_token) ??
		asString(payload.accessToken) ??
		asString(payload.access_token) ??
		asString(payload.token);

	if (!accessToken) {
		throw new ApiError(0, "Resposta de login sem token.");
	}

	return {
		accessToken,
		refreshToken:
			asString(content.refreshToken) ??
			asString(content.refresh_token) ??
			asString(payload.refreshToken) ??
			asString(payload.refresh_token),
		expiresIn:
			asNumber(content.expiresIn) ??
			asNumber(content.expires_in) ??
			asNumber(payload.expiresIn) ??
			asNumber(payload.expires_in),
		tokenType:
			asString(content.tokenType) ??
			asString(content.token_type) ??
			asString(payload.tokenType) ??
			asString(payload.token_type) ??
			DEFAULT_TOKEN_TYPE,
	};
}

function parseLoginResult(payload: unknown): LoginResult {
	const tokens = parseAuthTokens(payload);

	if (!isRecord(payload)) {
		throw new ApiError(0, "Resposta de login inválida.");
	}

	const content = isRecord(payload.content) ? payload.content : payload;
	const customer = parseCustomer(content.customer);

	if (!customer) {
		throw new ApiError(0, "Resposta de login sem dados do usuário.");
	}

	return {
		...tokens,
		customer,
	};
}

function recordServiceError(functionName: string, error: unknown): void {
	const apiError = toApiError(error);
	const parsed = safeParseAxiosRequestData(apiError.config?.data);

	firebaseErrorMessageStore.getState().setFirebaseErrorMessage({
		functionName,
		requestData: parsed ? maskSensitive(parsed) : undefined,
		status: apiError.response?.status,
		errorMessage: apiError.message,
		baseURL: `${apiError.config?.baseURL ?? ""}${apiError.config?.url ?? ""}`,
	});

	void captureAndRecordError(functionName);
}

function toServiceError(error: unknown): ApiError {
	if (error instanceof ApiError) {
		return error;
	}

	const apiError = toApiError(error);

	return new ApiError(
		apiError.response?.status ?? 0,
		resolveLoginErrorMessage(error),
		getApiErrorCode(error),
	);
}

export async function register(
	credentials: RegisterCredentials,
): Promise<RegisterResult> {
	try {
		const response = await apiConfig.post<unknown>(AUTH_REGISTER_PATH, {
			firstName: credentials.firstName,
			...(credentials.lastName
				? { lastName: credentials.lastName }
				: {}),
			email: credentials.email,
			password: credentials.password,
		});

		return {
			message: getBackendMessage(
				response.data,
				"Conta criada com sucesso.",
			),
		};
	} catch (error) {
		recordServiceError("register", error);
		throw toServiceError(error);
	}
}

export async function login(
	credentials: LoginCredentials,
): Promise<LoginResult> {
	try {
		const response = await apiConfig.post<unknown>(AUTH_LOGIN_PATH, {
			email: credentials.email,
			password: credentials.password,
		});

		return parseLoginResult(response.data);
	} catch (error) {
		recordServiceError("login", error);
		throw toServiceError(error);
	}
}

/** Setup inicial — POST /customer/financial */
export async function createFinancial(
	data: CreateFinancialData,
): Promise<FinancialResult> {
	try {
		const response = await apiConfig.post<unknown>(CUSTOMER_FINANCIAL_PATH, {
			salary: data.salary,
			balance: data.balance,
			defaultMonthlyBudget: data.defaultMonthlyBudget,
		});

		return {
			message: getBackendMessage(
				response.data,
				"Dados salvos com sucesso.",
			),
		};
	} catch (error) {
		recordServiceError("createFinancial", error);
		throw toServiceError(error);
	}
}

/** Atualização — PATCH /customer/financial (fallback POST se a API local/ngrok não tiver PatchMapping). */
export async function updateFinancial(
	data: UpdateFinancialData,
): Promise<FinancialResult> {
	const patchBody = {
		...(data.salary !== undefined ? { salary: data.salary } : {}),
		...(data.balance !== undefined ? { balance: data.balance } : {}),
		...(data.defaultMonthlyBudget !== undefined
			? { defaultMonthlyBudget: data.defaultMonthlyBudget }
			: {}),
	};

	try {
		const response = await apiConfig.patch<unknown>(
			CUSTOMER_FINANCIAL_PATH,
			patchBody,
		);

		return {
			message: getBackendMessage(
				response.data,
				"Dados atualizados com sucesso.",
			),
		};
	} catch (error) {
		const status = toApiError(error).response?.status;

		if (status === 404 || status === 405) {
			try {
				const current = await getFinancial();
				return await createFinancial({
					salary: data.salary ?? current?.salary ?? 0,
					balance: data.balance ?? current?.balance ?? 0,
					defaultMonthlyBudget:
						data.defaultMonthlyBudget ?? current?.defaultMonthlyBudget ?? 0,
				});
			} catch (fallbackError) {
				recordServiceError("updateFinancial", fallbackError);
				throw toServiceError(fallbackError);
			}
		}

		recordServiceError("updateFinancial", error);
		throw toServiceError(error);
	}
}

/** @deprecated Preferir createFinancial (POST) ou updateFinancial (PATCH). */
export async function saveFinancial(
	data: FinancialData,
): Promise<FinancialResult> {
	return createFinancial({
		salary: data.salary,
		balance: data.balance,
		defaultMonthlyBudget: data.defaultMonthlyBudget ?? 0,
	});
}

function parseCustomerFinancial(payload: unknown): CustomerFinancial | null {
	if (!isRecord(payload)) {
		return null;
	}

	const content = isRecord(payload.content) ? payload.content : payload;

	return {
		balance: asNumber(content.balance),
		salary: asNumber(content.salary),
		defaultMonthlyBudget: asNumber(content.defaultMonthlyBudget),
	};
}

export async function getFinancial(): Promise<CustomerFinancial | null> {
	try {
		const response = await apiConfig.get<unknown>(CUSTOMER_FINANCIAL_PATH);
		return parseCustomerFinancial(response.data);
	} catch (error) {
		const apiError = toApiError(error);

		if (apiError.response?.status === 404) {
			return null;
		}

		recordServiceError("getFinancial", error);
		throw toServiceError(error);
	}
}

function parseBudget(payload: unknown, month: number, year: number): CustomerBudget | null {
	if (!isRecord(payload)) {
		return null;
	}

	const content = isRecord(payload.content) ? payload.content : payload;
	const budget =
		asNumber(content.budget) ??
		asNumber(content.amount) ??
		asNumber(content.limit) ??
		asNumber(payload.budget);

	if (budget === undefined) {
		return null;
	}

	return {
		month: asNumber(content.month) ?? month,
		year: asNumber(content.year) ?? year,
		budget,
	};
}

export async function getBudget(
	month: number,
	year: number,
): Promise<CustomerBudget | null> {
	const safeMonth = Math.min(12, Math.max(1, Math.floor(month)));
	const safeYear = Math.floor(year);

	try {
		const response = await apiConfig.get<unknown>(CUSTOMER_BUDGET_PATH, {
			params: { month: safeMonth, year: safeYear },
		});

		return parseBudget(response.data, safeMonth, safeYear);
	} catch (error) {
		const apiError = toApiError(error);

		if (apiError.response?.status === 404) {
			return null;
		}

		recordServiceError("getBudget", error);
		throw toServiceError(error);
	}
}

export async function saveBudget(
	input: SaveBudgetInput,
): Promise<FinancialResult> {
	try {
		const response = await apiConfig.post<unknown>(CUSTOMER_BUDGET_PATH, {
			month: input.month,
			year: input.year,
			budget: input.budget,
		});

		return {
			message: getBackendMessage(response.data, "Orçamento salvo."),
		};
	} catch (error) {
		recordServiceError("saveBudget", error);
		throw toServiceError(error);
	}
}

export async function deleteBudget(
	month: number,
	year: number,
): Promise<FinancialResult> {
	try {
		const response = await apiConfig.delete<unknown>(CUSTOMER_BUDGET_PATH, {
			params: {
				month: Math.min(12, Math.max(1, Math.floor(month))),
				year: Math.floor(year),
			},
		});

		return {
			message: getBackendMessage(response.data, "Orçamento removido."),
		};
	} catch (error) {
		recordServiceError("deleteBudget", error);
		throw toServiceError(error);
	}
}

export const userService = {
	register,
	login,
	createFinancial,
	updateFinancial,
	saveFinancial,
	getFinancial,
	getBudget,
	saveBudget,
	deleteBudget,
};
