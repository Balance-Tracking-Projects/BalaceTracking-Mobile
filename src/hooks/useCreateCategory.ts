import { useCallback, useState } from "react";

import { tagService } from "@services/tag.service";
import { tagStore } from "@store/tagStore";
import {
	isDefaultTagName,
	isRemovedDefaultTag,
} from "@utils/defaultTags";

type UseCreateCategoryParams = {
	onSuccess?: () => void;
};

export function useCreateCategory({
	onSuccess,
}: UseCreateCategoryParams = {}) {
	const removedDefaultTags = tagStore((state) => state.removedDefaultTags);
	const errorMessage = tagStore((state) => state.errorMessage);

	const [name, setName] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);

	const canSubmit = Boolean(name.trim()) && !isSubmitting;

	const startSubmit = useCallback(() => {
		const trimmed = name.trim();

		if (!trimmed || isSubmitting) {
			return;
		}

		if (
			isDefaultTagName(trimmed) &&
			!isRemovedDefaultTag(trimmed, removedDefaultTags)
		) {
			tagStore
				.getState()
				.setErrorMessage("Esta categoria já existe em Padrão.");
			return;
		}

		tagStore.getState().setErrorMessage(null);
		setIsSubmitting(true);
	}, [isSubmitting, name, removedDefaultTags]);

	const submitCreate = useCallback(async () => {
		const trimmed = name.trim();

		if (!trimmed) {
			setIsSubmitting(false);
			return;
		}

		if (isDefaultTagName(trimmed)) {
			if (!isRemovedDefaultTag(trimmed, removedDefaultTags)) {
				tagStore
					.getState()
					.setErrorMessage("Esta categoria já existe em Padrão.");
				setIsSubmitting(false);
				return;
			}

			tagStore.getState().restoreDefaultTag(trimmed);
			tagStore.getState().setErrorMessage(null);
			setName("");
			setIsSubmitting(false);
			onSuccess?.();
			return;
		}

		tagStore.getState().setIsMutating(true);
		tagStore.getState().setErrorMessage(null);

		try {
			await tagService.createTag({ tag: trimmed });
			setName("");
			onSuccess?.();
		} catch (error) {
			const message =
				error instanceof Error
					? error.message
					: "Não foi possível criar a categoria.";
			tagStore.getState().setErrorMessage(message);
			setIsSubmitting(false);
		} finally {
			tagStore.getState().setIsMutating(false);
		}
	}, [name, onSuccess, removedDefaultTags]);

	const clearError = useCallback(() => {
		tagStore.getState().setErrorMessage(null);
	}, []);

	return {
		name,
		setName: (value: string) => {
			clearError();
			setName(value);
		},
		isSubmitting,
		errorMessage,
		canSubmit,
		startSubmit,
		submitCreate,
	};
}
