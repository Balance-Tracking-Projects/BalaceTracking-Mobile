export type RegisterCredentials = {
	firstName: string;
	lastName?: string;
	email: string;
	password: string;
};

export type RegisterResult = {
	message: string;
};

export type LoginCredentials = {
	email: string;
	password: string;
};

export type AuthTokens = {
	accessToken: string;
	refreshToken?: string;
	expiresIn?: number;
	tokenType: string;
};

export type Customer = {
	id: string;
	name: string;
	email: string;
	hasSalary?: boolean;
	/** Orçamento mensal — pendente no login (ver wiki log). */
	salary?: number;
	/** Saldo em conta — pendente no login (ver wiki log). */
	balance?: number;
};

export type LoginResult = AuthTokens & {
	customer: Customer;
	requiresPasswordChange: boolean;
};

export type PasswordResetRequestResult = {
	message: string;
};

export type ChangePasswordResult = {
	message: string;
};

export type FinancialData = {
	salary: number;
	balance: number;
	defaultMonthlyBudget?: number;
};

export type CreateFinancialData = {
	salary: number;
	balance: number;
	defaultMonthlyBudget: number;
};

export type UpdateFinancialData = {
	salary?: number;
	balance?: number;
	defaultMonthlyBudget?: number;
};

export type CustomerFinancial = {
	balance?: number;
	salary?: number;
	defaultMonthlyBudget?: number;
};

export type FinancialResult = {
	message: string;
};

export type CustomerBudget = {
	month: number;
	year: number;
	budget: number;
};

export type SaveBudgetInput = CustomerBudget;

export interface ApiResponse<T> {
	status: string;
	code: number;
	message?: string;
	error?: string;
	content?: T;
}

export interface CreateCustomerDeviceRequest {
	email: string;
	password: string;
	deviceId: string;
}

export interface CustomerDeviceRequestResponse {
	id: string;
	deviceId: string;
	createdDate?: string;
	expiresAt: string;
}

export interface CustomerDeviceResponse {
	authorizedDeviceId: string | null;
	pendingRequest: CustomerDeviceRequestResponse | null;
}

export interface ProcessCustomerDeviceRequest {
	id: string;
	accepted: boolean;
}

export type CreateCustomerDeviceResult = {
	message: string;
	request: CustomerDeviceRequestResponse;
};

export type ProcessCustomerDeviceResult = {
	message: string;
};

export class ApiError extends Error {
	readonly status: number;
	readonly code?: string;

	constructor(status: number, message: string, code?: string) {
		super(message);
		this.name = "ApiError";
		this.status = status;
		this.code = code;
	}
}
