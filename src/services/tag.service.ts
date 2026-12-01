import {
	ApiError,
	type CreateTagInput,
	type DeleteTagInput,
	type TagListResult,
	type TagMutationResult,
} from "@domain/tag";
import { captureAndRecordError } from "@sdks/sdkHub";
import { apiConfig } from "@services/api";
import { firebaseErrorMessageStore } from "@store/firebaseErrorMessageStore";
import {
	getApiErrorCode,
	getBackendMessage,
	isRecord,
	toApiError,
} from "@utils/requestError";

const CUSTOMER_TAG_PATH = "/customer/tag";

function asString(value: unknown): string | undefined {
	return typeof value === "string" && value.length > 0 ? value : undefined;
}

function parseTagNames(value: unknown): string[] {
	if (Array.isArray(value)) {
		return value
			.map((item) => {
				if (typeof item === "string") {
					return item.trim();
				}

				if (isRecord(item)) {
					return (
						asString(item.tag) ??
						asString(item.name) ??
						asString(item.label)
					);
				}

				return undefined;
			})
			.filter((item): item is string => Boolean(item));
	}

	if (typeof value === "string" && value.trim()) {
		return [value.trim()];
	}

	return [];
}

function extractTagsFromPayload(payload: unknown): string[] {
	if (!isRecord(payload)) {
		return [];
	}

	const content = isRecord(payload.content) ? payload.content : payload;

	if (isRecord(content)) {
		for (const key of ["tags", "tagList", "items"] as const) {
			const parsed = parseTagNames(content[key]);

			if (parsed.length > 0) {
				return parsed;
			}
		}
	}

	return parseTagNames(content);
}

function parseTagList(payload: unknown): TagListResult {
	if (!isRecord(payload)) {
		return { tags: [] };
	}

	return {
		tags: extractTagsFromPayload(payload),
		message: asString(payload.message) ?? asString(payload.mensagem),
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

function toServiceError(error: unknown, fallback: string): ApiError {
	if (error instanceof ApiError) {
		return error;
	}

	const apiError = toApiError(error);

	return new ApiError(
		apiError.response?.status ?? 0,
		apiError.message || fallback,
		getApiErrorCode(error),
	);
}

export async function listTags(): Promise<TagListResult> {
	try {
		const response = await apiConfig.get<unknown>(CUSTOMER_TAG_PATH);
		return parseTagList(response.data);
	} catch (error) {
		recordServiceError("listTags", error);
		throw toServiceError(error, "Não foi possível carregar as categorias.");
	}
}

export async function createTag(
	input: CreateTagInput,
): Promise<TagMutationResult> {
	const tag = input.tag.trim();

	if (!tag) {
		throw new ApiError(400, "Informe o nome da categoria.");
	}

	try {
		const response = await apiConfig.post<unknown>(CUSTOMER_TAG_PATH, { tag });

		return {
			message: getBackendMessage(
				response.data,
				"Categoria criada com sucesso.",
			),
		};
	} catch (error) {
		recordServiceError("createTag", error);
		throw toServiceError(error, "Não foi possível criar a categoria.");
	}
}

export async function deleteTag(
	input: DeleteTagInput,
): Promise<TagMutationResult> {
	const tag = input.tag.trim();

	if (!tag) {
		throw new ApiError(400, "Categoria inválida.");
	}

	try {
		const response = await apiConfig.delete<unknown>(CUSTOMER_TAG_PATH, {
			data: { tag },
		});

		return {
			message: getBackendMessage(
				response.data,
				"Categoria removida com sucesso.",
			),
		};
	} catch (error) {
		recordServiceError("deleteTag", error);
		throw toServiceError(error, "Não foi possível remover a categoria.");
	}
}

export const tagService = {
	listTags,
	createTag,
	deleteTag,
};
