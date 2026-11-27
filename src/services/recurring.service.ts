import { ApiError } from "@domain/auth";
import type {
	CompleteRecurringInput,
	CreateRecurringInput,
	RecurringTransaction,
	UpdateRecurringInput,
	AmountType,
	RecurrenceType,
	RecurringStatus,
	TransactionType,
} from "@domain/recurring";
import { captureAndRecordError } from "@sdks/sdkHub";
import { apiConfig } from "@services/api";
import { firebaseErrorMessageStore } from "@store/firebaseErrorMessageStore";
import {
	getApiErrorCode,
	getBackendMessage,
	isRecord,
	toApiError,
} from "@utils/requestError";

const RECURRING_PATH = "/transactions/recurring";
const COMPLETE_PATH = "/transaction/recurring";
const TIMEOUT_MS = 30_000;

function asString(value: unknown): string | undefined {
	return typeof value === "string" && value.length > 0 ? value : undefined;
}

function asNumber(value: unknown): number | undefined {
	if (typeof value === "number" && Number.isFinite(value)) {
		return value;
	}

	if (typeof value === "string" && value.trim().length > 0) {
		const parsed = Number(value.trim().replace(",", "."));
		return Number.isFinite(parsed) ? parsed : undefined;
	}

	return undefined;
}

function asAmountType(value: unknown): AmountType {
	return value === "VARIABLE" ? "VARIABLE" : "FIXED";
}

function asTransactionType(value: unknown): TransactionType {
	return value === "INCOME" ? "INCOME" : "EXPENSE";
}

function asRecurrenceType(value: unknown): RecurrenceType {
	return value === "SELECTED_MONTHS" ? "SELECTED_MONTHS" : "EVERY_MONTH";
}

function asRecurringStatus(value: unknown): RecurringStatus | undefined {
	if (value === "COMPLETED" || value === "PENDING" || value === "OVERDUE") {
		return value;
	}
	return undefined;
}

function asYearMonth(value: unknown): string | undefined {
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

function parseRecurring(value: unknown): RecurringTransaction | undefined {
	if (!isRecord(value)) {
		return undefined;
	}

	const id = asString(value.id);
	const title = asString(value.title);
	const dueDay = asNumber(value.dueDay);
	const tag = asString(value.tag) ?? "Outros";
	const startDate = asYearMonth(value.startDate) ?? asString(value.startDate);

	if (!id || !title || dueDay === undefined || !startDate) {
		return undefined;
	}

	const repeatMonths = Array.isArray(value.repeatMonths)
		? value.repeatMonths.filter((item): item is string => typeof item === "string")
		: undefined;

	return {
		id,
		title,
		amountType: asAmountType(value.amountType),
		amount: asNumber(value.amount),
		transactionType: asTransactionType(value.transactionType),
		dueDay,
		recurrenceType: asRecurrenceType(value.recurrenceType),
		repeatMonths,
		tag,
		startDate,
		endDate: asYearMonth(value.endDate) ?? asString(value.endDate),
		status: asRecurringStatus(value.status),
	};
}

function unwrapContent(payload: unknown): unknown {
	if (!isRecord(payload)) {
		return payload;
	}

	return payload.content !== undefined ? payload.content : payload;
}

function recordServiceError(method: string, error: unknown) {
	const apiError = toApiError(error);
	firebaseErrorMessageStore.getState().setFirebaseErrorMessage({
		functionName: `recurringService.${method}`,
		status: apiError.response?.status,
		errorMessage: apiError.message,
		baseURL: `${apiError.config?.baseURL ?? ""}${apiError.config?.url ?? ""}`,
	});
	void captureAndRecordError(`recurringService.${method}`);
}

function toServiceError(error: unknown): ApiError {
	const apiError = toApiError(error);
	const status = apiError.response?.status ?? 500;
	const message =
		getBackendMessage(apiError.response?.data, apiError.message) ||
		"Não foi possível concluir a operação.";
	return new ApiError(status, message, getApiErrorCode(error));
}

export async function listRecurring(): Promise<RecurringTransaction[]> {
	try {
		const response = await apiConfig.get<unknown>(RECURRING_PATH, {
			timeout: TIMEOUT_MS,
		});
		const content = unwrapContent(response.data);
		const list = Array.isArray(content)
			? content
			: isRecord(content) && Array.isArray(content.items)
				? content.items
				: [];

		return list
			.map(parseRecurring)
			.filter((item): item is RecurringTransaction => Boolean(item));
	} catch (error) {
		recordServiceError("listRecurring", error);
		throw toServiceError(error);
	}
}

export async function createRecurring(
	input: CreateRecurringInput,
): Promise<RecurringTransaction> {
	try {
		const response = await apiConfig.post<unknown>(
			RECURRING_PATH,
			{
				title: input.title.trim(),
				amountType: input.amountType,
				amount: input.amountType === "FIXED" ? input.amount : null,
				transactionType: input.transactionType,
				dueDay: input.dueDay,
				recurrenceType: input.recurrenceType,
				repeatMonths: input.repeatMonths,
				tag: input.tag.trim(),
				startDate: input.startDate,
				endDate: input.endDate,
			},
			{ timeout: TIMEOUT_MS },
		);

		const parsed = parseRecurring(unwrapContent(response.data));
		if (!parsed) {
			throw new ApiError(500, "Resposta inválida ao criar conta.");
		}

		return parsed;
	} catch (error) {
		recordServiceError("createRecurring", error);
		throw toServiceError(error);
	}
}

export async function updateRecurring(
	input: UpdateRecurringInput,
): Promise<RecurringTransaction> {
	const safeId = input.id.trim();
	if (!safeId) {
		throw new ApiError(400, "Conta inválida.");
	}

	try {
		const response = await apiConfig.patch<unknown>(
			`${RECURRING_PATH}/${encodeURIComponent(safeId)}`,
			{
				title: input.title.trim(),
				amountType: input.amountType,
				amount: input.amountType === "FIXED" ? input.amount : null,
				transactionType: input.transactionType,
				dueDay: input.dueDay,
				recurrenceType: input.recurrenceType,
				repeatMonths: input.repeatMonths,
				tag: input.tag.trim(),
				startDate: input.startDate,
				endDate: input.endDate,
			},
			{ timeout: TIMEOUT_MS },
		);

		const parsed = parseRecurring(unwrapContent(response.data));
		if (!parsed) {
			throw new ApiError(500, "Resposta inválida ao atualizar conta.");
		}

		return parsed;
	} catch (error) {
		recordServiceError("updateRecurring", error);
		throw toServiceError(error);
	}
}

export async function deleteRecurring(id: string): Promise<void> {
	const safeId = id.trim();
	if (!safeId) {
		throw new ApiError(400, "Conta inválida.");
	}

	try {
		await apiConfig.delete(`${RECURRING_PATH}/${encodeURIComponent(safeId)}`, {
			timeout: TIMEOUT_MS,
		});
	} catch (error) {
		recordServiceError("deleteRecurring", error);
		throw toServiceError(error);
	}
}

export async function completeRecurring(
	input: CompleteRecurringInput,
): Promise<void> {
	const safeId = input.id.trim();
	if (!safeId) {
		throw new ApiError(400, "Conta inválida.");
	}

	try {
		const body: { month: string; amount?: number } = {
			month: input.month,
		};
		if (input.amount !== undefined) {
			body.amount = input.amount;
		}

		await apiConfig.post(
			`${COMPLETE_PATH}/${encodeURIComponent(safeId)}/complete`,
			body,
			{ timeout: TIMEOUT_MS },
		);
	} catch (error) {
		recordServiceError("completeRecurring", error);
		throw toServiceError(error);
	}
}

export const recurringService = {
	listRecurring,
	createRecurring,
	updateRecurring,
	deleteRecurring,
	completeRecurring,
};
