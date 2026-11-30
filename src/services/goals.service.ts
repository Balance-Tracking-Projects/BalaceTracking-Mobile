import { ApiError } from "@domain/auth";
import type {
	CreateGoalInput,
	CustomerGoal,
	GoalStatus,
	UpdateGoalInput,
} from "@domain/finances";
import { captureAndRecordError } from "@sdks/sdkHub";
import { apiConfig } from "@services/api";
import { firebaseErrorMessageStore } from "@store/firebaseErrorMessageStore";
import {
	getApiErrorCode,
	getBackendMessage,
	isRecord,
	toApiError,
} from "@utils/requestError";

const GOALS_PATH = "/customer/goals";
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

function asGoalStatus(value: unknown): GoalStatus {
	if (
		value === "ACHIEVED" ||
		value === "ON_TRACK" ||
		value === "AT_RISK" ||
		value === "OVERDUE"
	) {
		return value;
	}
	return "ON_TRACK";
}

function recordServiceError(method: string, error: unknown) {
	const apiError = toApiError(error);
	firebaseErrorMessageStore.getState().setFirebaseErrorMessage({
		functionName: `goalsService.${method}`,
		status: apiError.response?.status,
		errorMessage: apiError.message,
		baseURL: `${apiError.config?.baseURL ?? ""}${apiError.config?.url ?? ""}`,
	});
	void captureAndRecordError(`goalsService.${method}`);
}

function toServiceError(error: unknown): ApiError {
	if (error instanceof ApiError) {
		return error;
	}

	const apiError = toApiError(error);
	const status = apiError.response?.status ?? 500;
	const message =
		getBackendMessage(apiError.response?.data, apiError.message) ||
		"Não foi possível concluir a operação.";
	return new ApiError(status, message, getApiErrorCode(error));
}

function parseGoal(value: unknown): CustomerGoal | undefined {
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

	const remainingAmount =
		asNumber(value.remainingAmount) ?? Math.max(0, targetAmount - savedAmount);
	const progressPercentage =
		asNumber(value.progressPercentage) ??
		(targetAmount > 0 ? Math.min(100, (savedAmount / targetAmount) * 100) : 0);

	return {
		id,
		title,
		targetAmount,
		savedAmount,
		remainingAmount,
		progressPercentage,
		targetDate,
		monthsRemaining: asNumber(value.monthsRemaining),
		requiredMonthlySaving: asNumber(value.requiredMonthlySaving),
		monthlySurplus: asNumber(value.monthlySurplus),
		monthlySavingSharePercentage: asNumber(value.monthlySavingSharePercentage),
		projectedAmount: asNumber(value.projectedAmount),
		estimatedCompletionMonth: asString(value.estimatedCompletionMonth),
		status: asGoalStatus(value.status),
		createdDate: asString(value.createdDate),
		updateDate: asString(value.updateDate),
	};
}

function extractContent(payload: unknown): unknown {
	if (!isRecord(payload)) {
		return payload;
	}
	return payload.content !== undefined ? payload.content : payload;
}

export async function listGoals(): Promise<CustomerGoal[]> {
	try {
		const response = await apiConfig.get<unknown>(GOALS_PATH, {
			timeout: TIMEOUT_MS,
		});
		const content = extractContent(response.data);
		const list = Array.isArray(content)
			? content
			: isRecord(content) && Array.isArray(content.items)
				? content.items
				: [];

		return list
			.map(parseGoal)
			.filter((item): item is CustomerGoal => Boolean(item));
	} catch (error) {
		recordServiceError("listGoals", error);
		throw toServiceError(error);
	}
}

export async function getGoal(id: string): Promise<CustomerGoal> {
	try {
		const response = await apiConfig.get<unknown>(`${GOALS_PATH}/${id}`, {
			timeout: TIMEOUT_MS,
		});
		const goal = parseGoal(extractContent(response.data));
		if (!goal) {
			throw new ApiError(0, "Meta inválida.");
		}
		return goal;
	} catch (error) {
		recordServiceError("getGoal", error);
		throw toServiceError(error);
	}
}

export async function createGoal(input: CreateGoalInput): Promise<CustomerGoal> {
	try {
		const response = await apiConfig.post<unknown>(
			GOALS_PATH,
			{
				title: input.title,
				targetAmount: input.targetAmount,
				...(input.savedAmount !== undefined
					? { savedAmount: input.savedAmount }
					: {}),
				targetDate: input.targetDate,
			},
			{ timeout: TIMEOUT_MS },
		);
		const goal = parseGoal(extractContent(response.data));
		if (!goal) {
			throw new ApiError(0, "Resposta de criação de meta inválida.");
		}
		return goal;
	} catch (error) {
		recordServiceError("createGoal", error);
		throw toServiceError(error);
	}
}

export async function updateGoal(
	id: string,
	input: UpdateGoalInput,
): Promise<CustomerGoal> {
	try {
		const response = await apiConfig.patch<unknown>(
			`${GOALS_PATH}/${id}`,
			{
				...(input.title !== undefined ? { title: input.title } : {}),
				...(input.targetAmount !== undefined
					? { targetAmount: input.targetAmount }
					: {}),
				...(input.savedAmount !== undefined
					? { savedAmount: input.savedAmount }
					: {}),
				...(input.targetDate !== undefined
					? { targetDate: input.targetDate }
					: {}),
			},
			{ timeout: TIMEOUT_MS },
		);
		const goal = parseGoal(extractContent(response.data));
		if (!goal) {
			throw new ApiError(0, "Resposta de atualização de meta inválida.");
		}
		return goal;
	} catch (error) {
		recordServiceError("updateGoal", error);
		throw toServiceError(error);
	}
}

export async function deleteGoal(id: string): Promise<{ message: string }> {
	try {
		const response = await apiConfig.delete<unknown>(`${GOALS_PATH}/${id}`, {
			timeout: TIMEOUT_MS,
		});
		return {
			message: getBackendMessage(response.data, "Meta removida."),
		};
	} catch (error) {
		recordServiceError("deleteGoal", error);
		throw toServiceError(error);
	}
}

export const goalsService = {
	listGoals,
	getGoal,
	createGoal,
	updateGoal,
	deleteGoal,
};
