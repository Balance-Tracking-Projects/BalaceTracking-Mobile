import {
	ApiError,
	type CostHistoryItem,
	type CostHistoryPage,
	type CostRecord,
	type CreateCostInput,
	type CreateCostResult,
	type AnnualExpenseMetrics,
	type CategoryRank,
	type ListCostsByMonthResult,
	type MonthlyCostItem,
	type TransactionSuggestion,
	type UpdateTransactionInput,
} from "@domain/chat";
import { captureAndRecordError } from "@sdks/sdkHub";
import { apiConfig } from "@services/api";
import { firebaseErrorMessageStore } from "@store/firebaseErrorMessageStore";
import {
	getApiErrorCode,
	getBackendMessage,
	isRecord,
	toApiError,
} from "@utils/requestError";
import { toApiLocalDateTime } from "@utils/parseApiDateTime";

const TRANSACTIONS_PATH = "/transactions";
const TRANSACTIONS_HISTORY_PATH = "/transactions/history";
const TRANSACTIONS_MONTHLY_PATH = "/transactions/monthly";
const TRANSACTIONS_ANNUAL_PATH = "/transactions/annual";
const TRANSACTIONS_SUGGESTIONS_PATH = "/transactions/suggestions";
const TRANSACTIONS_RANK_PATH = "/transactions/monthly/rank";
const COST_TIMEOUT_MS = 60_000;
const CREATE_COST_TIMEOUT_MS = 5_000;
const CREATE_COST_MAX_RETRIES = 3;
const CREATE_COST_RETRY_DELAY_MS = 300;

let inFlightCreateCost: {
	key: string;
	promise: Promise<CreateCostResult>;
} | null = null;

function formatMessageDate(date = new Date()): string {
	return toApiLocalDateTime(date);
}

function asString(value: unknown): string | undefined {
	return typeof value === "string" && value.length > 0 ? value : undefined;
}

function asNumber(value: unknown): number | undefined {
	if (typeof value === "number" && Number.isFinite(value)) {
		return value;
	}

	if (typeof value === "string" && value.trim().length > 0) {
		const trimmed = value.trim();
		const normalized = trimmed.includes(",")
			? trimmed.replace(/\./g, "").replace(",", ".")
			: trimmed;
		const parsed = Number(normalized);
		return Number.isFinite(parsed) ? parsed : undefined;
	}

	return undefined;
}

function readMoney(value: Record<string, unknown>): number | undefined {
	return (
		asNumber(value.amount) ??
		asNumber(value.price) ??
		asNumber(value.valor) ??
		asNumber(value.value)
	);
}

function parseCostRecord(value: unknown): CostRecord | undefined {
	if (!isRecord(value)) {
		return undefined;
	}

	const name =
		asString(value.name) ?? asString(value.title) ?? asString(value.nome);
	const price = readMoney(value);
	const category =
		asString(value.category) ??
		asString(value.categoria) ??
		(Array.isArray(value.tags) && typeof value.tags[0] === "string"
			? value.tags[0]
			: undefined);
	const date =
		asString(value.date) ??
		asString(value.spentDate) ??
		asString(value.data);

	if (!name && price === undefined) {
		return undefined;
	}

	return {
		name: name ?? "Gasto",
		description: asString(value.description) ?? asString(value.descricao),
		price: price ?? 0,
		category,
		date,
	};
}

function parseCreateCostResult(payload: unknown): CreateCostResult {
	if (!isRecord(payload)) {
		return {
			message: "Gasto processado com sucesso.",
			raw: payload,
		};
	}

	const nestedContent = isRecord(payload.content) ? payload.content : null;
	const cost =
		(nestedContent ? parseCostRecord(nestedContent) : undefined) ??
		(nestedContent && isRecord(nestedContent.cost)
			? parseCostRecord(nestedContent.cost)
			: undefined) ??
		parseCostRecord(payload) ??
		(isRecord(payload.cost) ? parseCostRecord(payload.cost) : undefined);

	const fallbackMessage = "Gasto processado com sucesso.";
	const message = cost
		? (asString(payload.message) ?? asString(payload.mensagem) ?? "")
		: (asString(payload.message) ??
			asString(payload.mensagem) ??
			getBackendMessage(payload, fallbackMessage));

	return {
		message,
		cost,
		raw: payload,
	};
}

function parseHistoryItem(value: unknown): CostHistoryItem | undefined {
	const cost = parseCostRecord(value);
	if (!cost || !isRecord(value)) {
		return undefined;
	}

	const id =
		asString(value.id) ??
		asString(value.costId) ??
		asString(value.uuid);

	const message =
		asString(value.message) ??
		asString(value.mensagem) ??
		asString(value.originalMessage) ??
		asString(value.userMessage) ??
		cost.description;

	return {
		...cost,
		id,
		message,
	};
}

function extractHistoryArray(payload: unknown): unknown[] {
	if (Array.isArray(payload)) {
		return payload;
	}

	if (!isRecord(payload)) {
		return [];
	}

	const content = isRecord(payload.content) ? payload.content : payload;

	if (Array.isArray(content)) {
		return content;
	}

	if (!isRecord(content)) {
		return [];
	}

	for (const key of ["content", "items", "costs", "history", "data"] as const) {
		const value = content[key];
		if (Array.isArray(value)) {
			return value;
		}
	}

	return [];
}

function parseCostHistoryPage(payload: unknown, requestedPage: number): CostHistoryPage {
	const items = extractHistoryArray(payload)
		.map(parseHistoryItem)
		.filter((item): item is CostHistoryItem => Boolean(item));

	const pageMeta = isRecord(payload)
		? isRecord(payload.content)
			? payload.content
			: payload
		: null;

	const totalPages =
		pageMeta && isRecord(pageMeta)
			? asNumber(pageMeta.totalPages) ?? asNumber(pageMeta.total_pages)
			: undefined;
	const currentPage =
		pageMeta && isRecord(pageMeta)
			? asNumber(pageMeta.number) ??
				asNumber(pageMeta.page) ??
				requestedPage
			: requestedPage;
	const last =
		pageMeta && isRecord(pageMeta) && typeof pageMeta.last === "boolean"
			? pageMeta.last
			: undefined;

	const hasMore =
		items.length === 0
			? false
			: last === true
				? false
				: last === false
					? true
					: totalPages !== undefined
						? requestedPage + 1 < totalPages
						: true;

	return {
		items,
		page: currentPage ?? requestedPage,
		totalPages,
		hasMore,
		raw: payload,
	};
}

function recordServiceError(functionName: string, error: unknown): void {
	const apiError = toApiError(error);

	firebaseErrorMessageStore.getState().setFirebaseErrorMessage({
		functionName,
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
		apiError.message || "Não foi possível registrar o gasto.",
		getApiErrorCode(error),
	);
}

function delay(ms: number): Promise<void> {
	return new Promise((resolve) => {
		setTimeout(resolve, ms);
	});
}

function buildCreateCostKey(
	input: CreateCostInput,
	trimmedMessage?: string,
): string {
	const explicitKey = input.idempotencyKey?.trim();
	if (explicitKey) {
		return explicitKey;
	}

	const messagePart = trimmedMessage ?? "";
	const audioPart = input.audio?.uri ?? "";
	const datePart = input.messageDate ?? "";
	return `${datePart}|${messagePart}|${audioPart}`;
}

function isNonRetryableCreateCostError(error: unknown): boolean {
	if (error instanceof ApiError) {
		return error.status === 401 || error.status === 403;
	}

	const status = toApiError(error).response?.status;
	return status === 401 || status === 403;
}

function buildCreateCostFormData(
	trimmedMessage: string | undefined,
	audio: CreateCostInput["audio"],
): FormData {
	const formData = new FormData();

	if (trimmedMessage) {
		formData.append("message", trimmedMessage);
	}

	if (audio?.uri) {
		formData.append("audio", {
			uri: audio.uri,
			name: audio.name,
			type: audio.mimeType,
		} as unknown as Blob);
	}

	return formData;
}

/**
 * POST /transactions?messageDate=…
 * multipart: `message` (texto) e/ou `audio` (arquivo).
 */
export async function createCost(
	input: CreateCostInput,
): Promise<CreateCostResult> {
	const trimmedMessage = input.message?.trim();
	const hasMessage = Boolean(trimmedMessage);
	const hasAudio = Boolean(input.audio?.uri);

	if (!hasMessage && !hasAudio) {
		throw new ApiError(400, "Informe uma mensagem ou um áudio.");
	}

	const requestKey = buildCreateCostKey(
		input,
		hasMessage ? trimmedMessage : undefined,
	);

	if (inFlightCreateCost && inFlightCreateCost.key === requestKey) {
		return inFlightCreateCost.promise;
	}

	const messageDate = input.messageDate ?? formatMessageDate();
	const path = `${TRANSACTIONS_PATH}?messageDate=${encodeURIComponent(messageDate)}`;

	const execution = (async () => {
		let lastError: unknown;

		for (let attempt = 0; attempt <= CREATE_COST_MAX_RETRIES; attempt += 1) {
			const controller = new AbortController();
			const timeoutId = setTimeout(() => {
				controller.abort();
			}, CREATE_COST_TIMEOUT_MS);

			try {
				const formData = buildCreateCostFormData(
					hasMessage ? trimmedMessage : undefined,
					input.audio,
				);

				const response = await apiConfig.post<unknown>(path, formData, {
					headers: {
						Accept: "application/json",
						"Content-Type": "multipart/form-data",
						"Idempotency-Key": requestKey,
					},
					timeout: CREATE_COST_TIMEOUT_MS,
					signal: controller.signal,
				});

				return parseCreateCostResult(response.data);
			} catch (error) {
				lastError = error;
				if (!controller.signal.aborted) {
					controller.abort();
				}
				if (
					isNonRetryableCreateCostError(error) ||
					attempt >= CREATE_COST_MAX_RETRIES
				) {
					break;
				}
				await delay(CREATE_COST_RETRY_DELAY_MS);
			} finally {
				clearTimeout(timeoutId);
			}
		}

		recordServiceError("createCost", lastError);
		throw toServiceError(lastError);
	})();

	inFlightCreateCost = { key: requestKey, promise: execution };

	try {
		return await execution;
	} finally {
		if (inFlightCreateCost?.promise === execution) {
			inFlightCreateCost = null;
		}
	}
}

/**
 * GET /transactions/history?page=…
 * Entrada: page 0. Pull-to-refresh no topo: page 1, 2, …
 */
export async function getCostHistory(page: number): Promise<CostHistoryPage> {
	const safePage = Number.isFinite(page) && page >= 0 ? Math.floor(page) : 1;

	try {
		const response = await apiConfig.get<unknown>(TRANSACTIONS_HISTORY_PATH, {
			params: { page: safePage },
			headers: {
				Accept: "application/json",
			},
			timeout: COST_TIMEOUT_MS,
		});

		return parseCostHistoryPage(response.data, safePage);
	} catch (error) {
		recordServiceError("getCostHistory", error);
		throw toServiceError(error);
	}
}

function parseAmountType(
	value: unknown,
): MonthlyCostItem["amountType"] | undefined {
	return value === "FIXED" || value === "VARIABLE" ? value : undefined;
}

function parseYearMonth(value: unknown): string | undefined {
	if (typeof value === "string" && /^\d{4}-\d{2}/.test(value)) {
		return value.slice(0, 7);
	}

	if (isRecord(value)) {
		const year = asNumber(value.year);
		const month = asNumber(value.month);
		if (year !== undefined && month !== undefined) {
			return `${year}-${String(month).padStart(2, "0")}`;
		}
	}

	return undefined;
}

function parseMonthlyCostItem(value: unknown): MonthlyCostItem | undefined {
	if (!isRecord(value)) {
		return undefined;
	}

	const title =
		asString(value.title) ??
		asString(value.name) ??
		asString(value.nome);
	const price = readMoney(value);

	if (!title && price === undefined) {
		return undefined;
	}

	const tags = Array.isArray(value.tags)
		? value.tags.filter((tag): tag is string => typeof tag === "string")
		: [];

	const typeRaw = asString(value.type) ?? asString(value.transactionType);
	const type =
		typeRaw === "INCOME" || typeRaw === "EXPENSE" ? typeRaw : undefined;

	return {
		id:
			asString(value.id) ??
			asString(value.costId) ??
			asString(value.uuid),
		title: title ?? "Gasto",
		description: asString(value.description) ?? asString(value.descricao),
		message: asString(value.message) ?? asString(value.mensagem),
		price: price ?? 0,
		spentDate:
			asString(value.spentDate) ??
			asString(value.date) ??
			asString(value.recurringPlannedDate),
		createdDate: asString(value.createdDate),
		tags,
		customerId: asString(value.customerId),
		type,
		amountType: parseAmountType(value.amountType),
		recurringTransactionId: asString(value.recurringTransactionId),
		recurringReferenceMonth: parseYearMonth(value.recurringReferenceMonth),
		recurringPlannedDate: asString(value.recurringPlannedDate),
		status: asString(value.status),
	};
}

function extractMonthlyCostArray(payload: unknown): unknown[] {
	if (Array.isArray(payload)) {
		if (
			payload.length === 1 &&
			isRecord(payload[0]) &&
			Array.isArray(payload[0].content)
		) {
			return payload[0].content;
		}

		const nested = payload.flatMap((entry) => {
			if (isRecord(entry) && Array.isArray(entry.content)) {
				return entry.content;
			}

			return [entry];
		});

		return nested;
	}

	if (!isRecord(payload)) {
		return [];
	}

	if (Array.isArray(payload.content)) {
		return payload.content;
	}

	const content = isRecord(payload.content) ? payload.content : payload;

	if (isRecord(content)) {
		const categories = content.categories;
		if (Array.isArray(categories)) {
			return categories;
		}

		for (const key of [
			"content",
			"items",
			"costs",
			"data",
			"suggestions",
			"rank",
			"transactions",
		] as const) {
			const value = content[key];
			if (Array.isArray(value)) {
				return value;
			}
		}
	}

	return [];
}

function parseGroupedCosts(
	payload: unknown,
): { items: MonthlyCostItem[]; categories: CategoryRank[] } | null {
	if (!isRecord(payload)) {
		return null;
	}

	const content = isRecord(payload.content) ? payload.content : payload;
	if (!Array.isArray(content.categories)) {
		return null;
	}

	const items: MonthlyCostItem[] = [];
	const categories: CategoryRank[] = [];

	for (const row of content.categories) {
		if (!isRecord(row)) {
			continue;
		}

		const name =
			asString(row.category) ??
			asString(row.name) ??
			asString(row.tag) ??
			asString(row.title);

		if (!name) {
			continue;
		}

		const nested = ["transactions", "items", "costs", "entries"]
			.map((key) => row[key])
			.find((entry) => Array.isArray(entry));
		const parsed = (Array.isArray(nested) ? nested : [])
			.map(parseMonthlyCostItem)
			.filter((item): item is MonthlyCostItem => Boolean(item))
			.map((item) => ({
				...item,
				tags: item.tags.length > 0 ? item.tags : [name],
			}));

		items.push(...parsed);

		const explicitTotal = readMoney(row);
		const total =
			explicitTotal ?? parsed.reduce((sum, item) => sum + item.price, 0);
		const top = [...parsed].sort((left, right) => right.price - left.price).slice(0, 3);

		categories.push({ name, total, items: top });
	}

	if (categories.length === 0) {
		return null;
	}

	return {
		items,
		categories: categories.sort((left, right) => right.total - left.total),
	};
}

function parseMonthlyTotals(payload: unknown): {
	totalExpense?: number;
	totalIncome?: number;
	totalPlannedExpense?: number;
	totalPlannedIncome?: number;
} {
	if (!isRecord(payload)) {
		return {};
	}

	const content = isRecord(payload.content) ? payload.content : payload;

	return {
		totalExpense:
			asNumber(content.totalExpense) ?? asNumber(payload.totalExpense),
		totalIncome: asNumber(content.totalIncome) ?? asNumber(payload.totalIncome),
		totalPlannedExpense:
			asNumber(content.totalPlannedExpense) ??
			asNumber(payload.totalPlannedExpense),
		totalPlannedIncome:
			asNumber(content.totalPlannedIncome) ??
			asNumber(payload.totalPlannedIncome),
	};
}

function parseListCostsByMonth(payload: unknown): ListCostsByMonthResult {
	const grouped = parseGroupedCosts(payload);
	const envelope = Array.isArray(payload)
		? isRecord(payload[0])
			? payload[0]
			: null
		: isRecord(payload)
			? payload
			: null;
	const message = envelope
		? asString(envelope.message) ?? asString(envelope.mensagem)
		: undefined;
	const totals = parseMonthlyTotals(payload);

	if (grouped) {
		return {
			items: grouped.items,
			categories: grouped.categories,
			totalExpense: totals.totalExpense,
			totalIncome: totals.totalIncome,
			totalPlannedExpense: totals.totalPlannedExpense,
			totalPlannedIncome: totals.totalPlannedIncome,
			message,
			raw: payload,
		};
	}

	const root = isRecord(payload)
		? isRecord(payload.content)
			? payload.content
			: payload
		: null;
	const transactions = root && Array.isArray(root.transactions)
		? root.transactions
		: extractMonthlyCostArray(payload);

	const items = transactions
		.map(parseMonthlyCostItem)
		.filter((item): item is MonthlyCostItem => Boolean(item));

	return {
		items,
		totalExpense: totals.totalExpense,
		totalIncome: totals.totalIncome,
		totalPlannedExpense: totals.totalPlannedExpense,
		totalPlannedIncome: totals.totalPlannedIncome,
		message,
		raw: payload,
	};
}

/**
 * GET /transactions/monthly?month=&year=
 * Lista gastos do mês para a sessão Gastos.
 * (Postman/backend: GET — response APIResponse<List<TransactionResponse>>)
 */
export async function listCostsByMonth(
	month: number,
	year: number,
): Promise<ListCostsByMonthResult> {
	const safeMonth = Math.min(12, Math.max(1, Math.floor(month)));
	const safeYear = Math.floor(year);

	try {
		const response = await apiConfig.get<unknown>(TRANSACTIONS_MONTHLY_PATH, {
			params: { month: safeMonth, year: safeYear },
			headers: {
				Accept: "application/json",
			},
			timeout: COST_TIMEOUT_MS,
		});

		return parseListCostsByMonth(response.data);
	} catch (error) {
		recordServiceError("listCostsByMonth", error);
		throw toServiceError(error);
	}
}

const ANNUAL_MONTHS = [
	["jan", "Janeiro"],
	["feb", "Fevereiro"],
	["mar", "Março"],
	["apr", "Abril"],
	["may", "Maio"],
	["jun", "Junho"],
	["jul", "Julho"],
	["aug", "Agosto"],
	["sep", "Setembro"],
	["oct", "Outubro"],
	["nov", "Novembro"],
	["dec", "Dezembro"],
] as const;

function labelFromKey(value: string): string {
	const trimmed = value.trim();
	if (!trimmed) {
		return trimmed;
	}

	return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function parseAnnualMetrics(
	payload: unknown,
	year: number,
): AnnualExpenseMetrics | null {
	if (!isRecord(payload)) {
		return null;
	}

	const content = isRecord(payload.content) ? payload.content : payload;
	const spentByCategories = isRecord(content.spentByCategories)
		? content.spentByCategories
		: null;
	const spentByMonths = isRecord(content.spentByMonths)
		? content.spentByMonths
		: null;

	if (!spentByCategories && !spentByMonths && asNumber(content.totalExpense) === undefined) {
		return null;
	}

	const categories = Object.entries(spentByCategories ?? {})
		.map(([name, amount]) => ({
			name: labelFromKey(name),
			total: asNumber(amount) ?? 0,
			items: [],
		}))
		.filter((category) => category.total > 0)
		.sort((left, right) => right.total - left.total);

	const months = ANNUAL_MONTHS.map(([key, label]) => ({
		key,
		label,
		amount: asNumber(spentByMonths?.[key]) ?? 0,
	})).filter((month) => month.amount > 0);

	const categoryTotal = categories.reduce((sum, category) => sum + category.total, 0);

	return {
		year: asNumber(content.year) ?? year,
		totalExpense: asNumber(content.totalExpense) ?? categoryTotal,
		totalIncome: asNumber(content.totalIncome) ?? 0,
		balance: asNumber(content.balance) ?? 0,
		monthlyAverage: asNumber(content.monthlyAverage) ?? 0,
		months,
		categories,
	};
}

/** GET /transactions/annual?year= */
export async function listCostsByYear(
	year: number,
): Promise<ListCostsByMonthResult> {
	const safeYear = Math.floor(year);

	try {
		const response = await apiConfig.get<unknown>(TRANSACTIONS_ANNUAL_PATH, {
			params: { year: safeYear },
			headers: {
				Accept: "application/json",
			},
			timeout: COST_TIMEOUT_MS,
		});

		const annual = parseAnnualMetrics(response.data, safeYear);
		if (annual) {
			const envelope = isRecord(response.data) ? response.data : null;
			return {
				items: [],
				categories: annual.categories,
				annual,
				message: envelope
					? asString(envelope.message) ?? asString(envelope.mensagem)
					: undefined,
				raw: response.data,
			};
		}

		return parseListCostsByMonth(response.data);
	} catch (error) {
		recordServiceError("listCostsByYear", error);
		throw toServiceError(error);
	}
}

function parseCategoryRank(value: unknown): CategoryRank | undefined {
	if (!isRecord(value)) {
		return undefined;
	}

	const name =
		asString(value.category) ??
		asString(value.name) ??
		asString(value.tag) ??
		asString(value.title) ??
		(Array.isArray(value.tags) && typeof value.tags[0] === "string"
			? value.tags[0]
			: undefined);
	if (!name) {
		return undefined;
	}

	const total =
		asNumber(value.total) ??
		asNumber(value.amount) ??
		asNumber(value.price) ??
		asNumber(value.value);

	const nestedItems = ["transactions", "items", "costs", "top", "entries"]
		.map((key) => value[key])
		.find((entry) => Array.isArray(entry));
	const parsedItems = (Array.isArray(nestedItems) ? nestedItems : [])
		.map(parseMonthlyCostItem)
		.filter((item): item is MonthlyCostItem => item !== undefined && item.type !== "INCOME")
		.map((item) => ({
			...item,
			tags: item.tags.length > 0 ? item.tags : [name],
		}));
	const items = [...parsedItems]
		.sort((left, right) => right.price - left.price)
		.slice(0, 3);
	const resolvedTotal =
		total ?? parsedItems.reduce((sum, item) => sum + item.price, 0);

	if (total === undefined && items.length === 0) {
		return undefined;
	}

	return { name, total: resolvedTotal, items };
}

function parseCategoryRanks(payload: unknown): CategoryRank[] {
	const rows =
		isRecord(payload) &&
		isRecord(payload.content) &&
		Array.isArray(payload.content.categories)
			? payload.content.categories
			: extractMonthlyCostArray(payload);

	return rows
		.map(parseCategoryRank)
		.filter((item): item is CategoryRank => Boolean(item))
		.sort((left, right) => right.total - left.total);
}

/** GET /transactions/monthly/rank?month=&year= */
export async function listMonthlyRank(
	month: number,
	year: number,
): Promise<CategoryRank[]> {
	const safeMonth = Math.min(12, Math.max(1, Math.floor(month)));
	const safeYear = Math.floor(year);

	try {
		const response = await apiConfig.get<unknown>(TRANSACTIONS_RANK_PATH, {
			params: { month: safeMonth, year: safeYear },
			headers: {
				Accept: "application/json",
				"Cache-Control": "no-cache",
			},
			timeout: COST_TIMEOUT_MS,
		});

		return parseCategoryRanks(response.data);
	} catch (error) {
		recordServiceError("listMonthlyRank", error);
		throw toServiceError(error);
	}
}

function parseSuggestion(value: unknown): TransactionSuggestion | undefined {
	if (typeof value === "string" && value.trim()) {
		return { title: value.trim(), tags: [] };
	}

	if (!isRecord(value)) {
		return undefined;
	}

	const title =
		asString(value.title) ??
		asString(value.name) ??
		asString(value.message) ??
		asString(value.tag);
	const tags = Array.isArray(value.tags)
		? value.tags.filter((tag): tag is string => typeof tag === "string")
		: [];

	if (!title) {
		return undefined;
	}

	return {
		id: asString(value.id),
		title,
		price: readMoney(value),
		tags,
	};
}

/** GET /transactions/suggestions */
export async function listTransactionSuggestions(): Promise<
	TransactionSuggestion[]
> {
	try {
		const response = await apiConfig.get<unknown>(TRANSACTIONS_SUGGESTIONS_PATH, {
			headers: {
				Accept: "application/json",
				"Cache-Control": "no-cache",
			},
			timeout: COST_TIMEOUT_MS,
		});

		return extractMonthlyCostArray(response.data)
			.map(parseSuggestion)
			.filter((item): item is TransactionSuggestion => Boolean(item));
	} catch (error) {
		recordServiceError("listTransactionSuggestions", error);
		throw toServiceError(error);
	}
}

/** PATCH /transactions/:id */
export async function updateTransaction(
	input: UpdateTransactionInput,
): Promise<MonthlyCostItem | undefined> {
	const id = input.id.trim();

	if (!id) {
		throw new ApiError(400, "Lançamento inválido.");
	}

	try {
		const response = await apiConfig.patch<unknown>(
			`${TRANSACTIONS_PATH}/${encodeURIComponent(id)}`,
			{
				title: input.title.trim(),
				description: input.description?.trim() ?? "",
				amount: input.price,
				date: input.spentDate,
				tags: input.tags,
				...(input.type ? { type: input.type } : {}),
			},
			{
				headers: {
					Accept: "application/json",
				},
				timeout: COST_TIMEOUT_MS,
			},
		);

		const items = extractMonthlyCostArray(response.data)
			.map(parseMonthlyCostItem)
			.filter((item): item is MonthlyCostItem => Boolean(item));

		return items[0] ?? parseMonthlyCostItem(response.data);
	} catch (error) {
		recordServiceError("updateTransaction", error);
		throw toServiceError(error);
	}
}

/** DELETE /transactions/:id */
export async function deleteTransaction(id: string): Promise<void> {
	const trimmed = id.trim();

	if (!trimmed) {
		throw new ApiError(400, "Lançamento inválido.");
	}

	try {
		await apiConfig.delete<unknown>(
			`${TRANSACTIONS_PATH}/${encodeURIComponent(trimmed)}`,
			{
				timeout: COST_TIMEOUT_MS,
			},
		);
	} catch (error) {
		recordServiceError("deleteTransaction", error);
		throw toServiceError(error);
	}
}

export const chatService = {
	createCost,
	getCostHistory,
	listCostsByMonth,
	listCostsByYear,
	listMonthlyRank,
	listTransactionSuggestions,
	updateTransaction,
	deleteTransaction,
};
