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
	type ChangePasswordResult,
	type CreateCustomerDeviceRequest,
	type CreateCustomerDeviceResult,
	type CreateFinancialData,
	type Customer,
	type CustomerBudget,
	type CustomerDeviceRequestResponse,
	type CustomerDeviceResponse,
	type CustomerFinancial,
	type FinancialData,
	type FinancialResult,
	type LoginCredentials,
	type LoginResult,
	type PasswordResetRequestResult,
	type ProcessCustomerDeviceRequest,
	type ProcessCustomerDeviceResult,
	type RegisterCredentials,
	type RegisterResult,
	type SaveBudgetInput,
	type UpdateFinancialData,
} from "@domain/auth";
import type {
	FinancialProjectionMonth,
	FinancialSummary,
	PreviousMonthBalance,
	ProjectionAmountType,
	ProjectionGoalRef,
	ProjectionRecurringItem,
} from "@domain/finances";

const AUTH_REGISTER_PATH = "/auth/register";
const AUTH_LOGIN_PATH = "/auth/login";
const AUTH_PASSWORD_RESET_PATH = "/auth/password-reset";
const AUTH_PASSWORD_PATH = "/auth/password";
const CUSTOMER_FINANCIAL_PATH = "/customer/financial";
const CUSTOMER_FINANCIAL_SUMMARY_PATH = "/customer/financial/summary";
const CUSTOMER_FINANCIAL_PROJECTION_PATH = "/customer/financial/projection";
const CUSTOMER_PREVIOUS_MONTH_BALANCE_PATH =
	"/customer/financial/previous-month-balance";
const CUSTOMER_BUDGET_PATH = "/customer/budget";
const CUSTOMER_DEVICE_PATH = "/customer/device";
const CUSTOMER_DEVICE_PROCESS_PATH = "/customer/device/process";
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
	const requiresPasswordChange = content.requiresPasswordChange === true;

	if (!customer) {
		throw new ApiError(0, "Resposta de login sem dados do usuário.");
	}

	return {
		...tokens,
		customer,
		requiresPasswordChange,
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

export async function requestPasswordReset(
	email: string,
): Promise<PasswordResetRequestResult> {
	try {
		const response = await apiConfig.post<unknown>(
			AUTH_PASSWORD_RESET_PATH,
			{
				email: email.trim(),
			},
			{
				headers: {
					Authorization: undefined,
				},
			},
		);

		return {
			message: getBackendMessage(
				response.data,
				"Se o e-mail estiver cadastrado, enviaremos um código de acesso.",
			),
		};
	} catch (error) {
		recordServiceError("requestPasswordReset", error);
		throw toServiceError(error);
	}
}

export async function changePassword(
	newPassword: string,
): Promise<ChangePasswordResult> {
	try {
		const response = await apiConfig.patch<unknown>(AUTH_PASSWORD_PATH, {
			newPassword,
		});

		return {
			message: getBackendMessage(
				response.data,
				"Senha alterada com sucesso.",
			),
		};
	} catch (error) {
		recordServiceError("changePassword", error);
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

function extractContent(payload: unknown): unknown {
	if (!isRecord(payload)) {
		return payload;
	}
	return payload.content !== undefined ? payload.content : payload;
}

function parseFinancialSummary(payload: unknown): FinancialSummary {
	const content = extractContent(payload);
	const record = isRecord(content) ? content : {};
	const monthlyFixedExpenses = asNumber(record.monthlyFixedExpenses) ?? 0;
	const monthlyEstimatedVariableExpenses =
		asNumber(record.monthlyEstimatedVariableExpenses) ?? 0;

	return {
		balance: asNumber(record.balance) ?? 0,
		salary: asNumber(record.salary) ?? 0,
		monthlyFixedIncome: asNumber(record.monthlyFixedIncome) ?? 0,
		totalMonthlyIncome: asNumber(record.totalMonthlyIncome) ?? 0,
		monthlyFixedExpenses,
		monthlyEstimatedVariableExpenses,
		totalMonthlyExpenses:
			asNumber(record.totalMonthlyExpenses) ??
			monthlyFixedExpenses + monthlyEstimatedVariableExpenses,
		monthlySurplus: asNumber(record.monthlySurplus) ?? 0,
		variableExpensesCount: asNumber(record.variableExpensesCount) ?? 0,
	};
}

function asAmountType(value: unknown): ProjectionAmountType {
	return value === "VARIABLE" ? "VARIABLE" : "FIXED";
}

function parseProjectionItem(value: unknown): ProjectionRecurringItem | undefined {
	if (!isRecord(value)) {
		return undefined;
	}

	const id = asString(value.id);
	const title = asString(value.title);
	const dueDay = asNumber(value.dueDay);
	if (!id || !title || dueDay === undefined) {
		return undefined;
	}

	const amountType = asAmountType(value.amountType);
	return {
		id,
		title,
		amountType,
		amount: asNumber(value.amount),
		dueDay,
		tag: asString(value.tag) ?? "Outros",
	};
}

function parseProjectionGoal(value: unknown): ProjectionGoalRef | undefined {
	if (!isRecord(value)) {
		return undefined;
	}

	const id = asString(value.id);
	const title = asString(value.title);
	const targetAmount = asNumber(value.targetAmount);
	const savedAmount = asNumber(value.savedAmount) ?? 0;
	const targetDate = asString(value.targetDate);
	if (!id || !title || targetAmount === undefined || !targetDate) {
		return undefined;
	}

	return { id, title, targetAmount, savedAmount, targetDate };
}

function parseProjectionMonth(value: unknown): FinancialProjectionMonth | undefined {
	if (!isRecord(value)) {
		return undefined;
	}

	const year = asNumber(value.year);
	const month = asNumber(value.month);
	if (year === undefined || month === undefined) {
		return undefined;
	}

	const incomes = Array.isArray(value.incomes)
		? value.incomes
				.map(parseProjectionItem)
				.filter((item): item is ProjectionRecurringItem => Boolean(item))
		: [];
	const expenses = Array.isArray(value.expenses)
		? value.expenses
				.map(parseProjectionItem)
				.filter((item): item is ProjectionRecurringItem => Boolean(item))
		: [];
	const goals = Array.isArray(value.goals)
		? value.goals
				.map(parseProjectionGoal)
				.filter((item): item is ProjectionGoalRef => Boolean(item))
		: [];

	return {
		year,
		month,
		currentMonth: value.currentMonth === true,
		salary: asNumber(value.salary) ?? 0,
		totalIncome: asNumber(value.totalIncome) ?? 0,
		totalExpenses: asNumber(value.totalExpenses) ?? 0,
		netAmount: asNumber(value.netAmount) ?? 0,
		projectedBalance: asNumber(value.projectedBalance) ?? 0,
		incomes,
		expenses,
		goals,
	};
}

function parsePreviousMonthBalance(
	payload: unknown,
): PreviousMonthBalance | null {
	const content = extractContent(payload);
	if (!isRecord(content)) {
		return null;
	}

	const closingBalance = asNumber(content.closingBalance);
	if (closingBalance === undefined) {
		return null;
	}

	return {
		referenceMonth: asString(content.referenceMonth) ?? "",
		currentBalance: asNumber(content.currentBalance) ?? 0,
		salary: asNumber(content.salary) ?? 0,
		totalIncome: asNumber(content.totalIncome) ?? 0,
		totalExpense: asNumber(content.totalExpense) ?? 0,
		totalPlannedIncome: asNumber(content.totalPlannedIncome) ?? 0,
		totalPlannedExpense: asNumber(content.totalPlannedExpense) ?? 0,
		closingBalance,
	};
}

/** GET /customer/financial/previous-month-balance */
export async function getPreviousMonthBalance(): Promise<PreviousMonthBalance | null> {
	try {
		const response = await apiConfig.get<unknown>(
			CUSTOMER_PREVIOUS_MONTH_BALANCE_PATH,
		);
		return parsePreviousMonthBalance(response.data);
	} catch (error) {
		recordServiceError("getPreviousMonthBalance", error);
		throw toServiceError(error);
	}
}

/** GET /customer/financial/summary */
export async function getFinancialSummary(): Promise<FinancialSummary> {
	try {
		const response = await apiConfig.get<unknown>(CUSTOMER_FINANCIAL_SUMMARY_PATH);
		return parseFinancialSummary(response.data);
	} catch (error) {
		recordServiceError("getFinancialSummary", error);
		throw toServiceError(error);
	}
}

/** GET /customer/financial/projection?months= */
export async function getFinancialProjection(
	months = 12,
): Promise<FinancialProjectionMonth[]> {
	const safeMonths = Math.min(60, Math.max(1, Math.floor(months)));

	try {
		const response = await apiConfig.get<unknown>(
			CUSTOMER_FINANCIAL_PROJECTION_PATH,
			{ params: { months: safeMonths } },
		);
		const content = extractContent(response.data);
		const list = Array.isArray(content) ? content : [];
		return list
			.map(parseProjectionMonth)
			.filter((item): item is FinancialProjectionMonth => Boolean(item));
	} catch (error) {
		recordServiceError("getFinancialProjection", error);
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

function parseCustomerDeviceRequest(
	value: unknown,
): CustomerDeviceRequestResponse | null {
	if (!isRecord(value)) {
		return null;
	}

	const id = asString(value.id);
	const deviceId = asString(value.deviceId);
	const expiresAt = asString(value.expiresAt);

	if (!id || !deviceId || !expiresAt) {
		return null;
	}

	return {
		id,
		deviceId,
		createdDate: asString(value.createdDate),
		expiresAt,
	};
}

function parseCustomerDeviceResponse(
	payload: unknown,
): CustomerDeviceResponse {
	const content = extractContent(payload);
	const record = isRecord(content) ? content : {};

	return {
		authorizedDeviceId: asString(record.authorizedDeviceId) ?? null,
		pendingRequest: parseCustomerDeviceRequest(record.pendingRequest),
	};
}

/** POST /customer/device (pública) */
export async function requestDeviceSwap(
	input: CreateCustomerDeviceRequest,
): Promise<CreateCustomerDeviceResult> {
	try {
		const response = await apiConfig.post<unknown>(
			CUSTOMER_DEVICE_PATH,
			{
				email: input.email.trim(),
				password: input.password,
				deviceId: input.deviceId,
			},
			{
				headers: {
					Authorization: undefined,
				},
			},
		);

		const content = extractContent(response.data);
		const parsed = parseCustomerDeviceRequest(content);

		return {
			message: getBackendMessage(
				response.data,
				"Solicitação de troca de dispositivo criada com sucesso.",
			),
			request: parsed ?? {
				id: "",
				deviceId: input.deviceId,
				expiresAt: "",
			},
		};
	} catch (error) {
		recordServiceError("requestDeviceSwap", error);
		throw toServiceError(error);
	}
}

/** GET /customer/device */
export async function getCustomerDevice(): Promise<CustomerDeviceResponse> {
	try {
		const response = await apiConfig.get<unknown>(CUSTOMER_DEVICE_PATH);
		return parseCustomerDeviceResponse(response.data);
	} catch (error) {
		recordServiceError("getCustomerDevice", error);
		throw toServiceError(error);
	}
}

/** POST /customer/device/process */
export async function processDeviceSwap(
	input: ProcessCustomerDeviceRequest,
): Promise<ProcessCustomerDeviceResult> {
	try {
		const response = await apiConfig.post<unknown>(
			CUSTOMER_DEVICE_PROCESS_PATH,
			{
				id: input.id,
				accepted: input.accepted,
			},
		);

		return {
			message: getBackendMessage(
				response.data,
				input.accepted
					? "Dispositivo autorizado atualizado com sucesso."
					: "Solicitação de troca de dispositivo recusada com sucesso.",
			),
		};
	} catch (error) {
		recordServiceError("processDeviceSwap", error);
		throw toServiceError(error);
	}
}

export const userService = {
	register,
	login,
	requestPasswordReset,
	changePassword,
	createFinancial,
	updateFinancial,
	saveFinancial,
	getFinancial,
	getPreviousMonthBalance,
	getFinancialSummary,
	getFinancialProjection,
	getBudget,
	saveBudget,
	deleteBudget,
	requestDeviceSwap,
	getCustomerDevice,
	processDeviceSwap,
};
