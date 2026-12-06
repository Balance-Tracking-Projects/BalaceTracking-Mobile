import { ApiError } from "@domain/auth";

export { ApiError };

export type ChatAudioFile = {
	uri: string;
	name: string;
	mimeType: string;
	durationMillis?: number;
};

export type CreateCostInput = {
	message?: string;
	audio?: ChatAudioFile;
	/** ISO local sem Z, ex.: 2026-08-19T00:34:40.309 */
	messageDate?: string;
	idempotencyKey?: string;
};

/** Schema alinhado ao POST /transactions (Postman Balancio). */
export type CostRecord = {
	id?: string;
	name: string;
	description?: string;
	price: number;
	category?: string;
	date?: string;
};

export type CreateCostResult = {
	message: string;
	cost?: CostRecord;
	raw: unknown;
};

/** Item do GET /transactions/history (Postman Balancio). */
export type CostHistoryItem = CostRecord & {
	id?: string;
	/** Texto original enviado pelo usuário, quando existir. */
	message?: string;
};

export type CostHistoryPage = {
	items: CostHistoryItem[];
	page: number;
	totalPages?: number;
	hasMore: boolean;
	raw: unknown;
};

export type TransactionType = "INCOME" | "EXPENSE";
export type TransactionAmountType = "FIXED" | "VARIABLE";
export type TransactionStatus = "PLANNED" | "COMPLETED" | (string & {});

/** Item do GET /transactions/monthly e /transactions/annual. */
export type MonthlyCostItem = {
	id?: string;
	title: string;
	description?: string;
	message?: string;
	price: number;
	spentDate?: string;
	createdDate?: string;
	tags: string[];
	customerId?: string;
	type?: TransactionType;
	amountType?: TransactionAmountType;
	recurringTransactionId?: string;
	recurringReferenceMonth?: string;
	recurringPlannedDate?: string;
	status?: TransactionStatus;
};

export type ListCostsByMonthResult = {
	items: MonthlyCostItem[];
	categories?: CategoryRank[];
	annual?: AnnualExpenseMetrics;
	totalExpense?: number;
	totalIncome?: number;
	totalPlannedExpense?: number;
	totalPlannedIncome?: number;
	message?: string;
	raw: unknown;
};

export type UpdateTransactionInput = {
	id: string;
	title: string;
	description?: string;
	price: number;
	spentDate?: string;
	tags: string[];
	type?: TransactionType;
};

export type TransactionSuggestion = {
	id?: string;
	title: string;
	price?: number;
	tags: string[];
};

export type CategoryRank = {
	name: string;
	total: number;
	items: MonthlyCostItem[];
};

export type AnnualMonthSpend = {
	key: string;
	label: string;
	amount: number;
};

/** Métricas do GET /transactions/annual?year= */
export type AnnualExpenseMetrics = {
	year: number;
	totalExpense: number;
	totalIncome: number;
	balance: number;
	monthlyAverage: number;
	months: AnnualMonthSpend[];
	categories: CategoryRank[];
};

export type ChatUiMessage = {
	id: string;
	role: "user" | "assistant";
	type: "text" | "audio" | "cost";
	text?: string;
	cost?: CostRecord;
	/** URI local persistida do áudio enviado (document directory). */
	audioUri?: string;
	durationMillis?: number;
	durationLabel?: string;
	currentTimeLabel?: string;
	audioProgress?: number;
	time?: string;
	messageDate?: string;
	status?: "sending" | "sent" | "error";
	animateEntrance?: boolean;
};
