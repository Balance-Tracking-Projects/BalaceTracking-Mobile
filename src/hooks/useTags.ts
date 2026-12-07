import { useCallback, useMemo } from "react";
import { useFocusEffect } from "@react-navigation/native";

import { tagService } from "@services/tag.service";
import { tagStore } from "@store/tagStore";
import {
	getVisibleDefaultTags,
	isDefaultTagName,
	splitCustomTags,
} from "@utils/defaultTags";

export function useTags() {
	const tags = tagStore((state) => state.tags);
	const removedDefaultTags = tagStore((state) => state.removedDefaultTags);
	const isLoading = tagStore((state) => state.isLoading);
	const isMutating = tagStore((state) => state.isMutating);
	const errorMessage = tagStore((state) => state.errorMessage);

	const customTags = useMemo(() => splitCustomTags(tags), [tags]);
	const defaultTags = useMemo(
		() => getVisibleDefaultTags(removedDefaultTags),
		[removedDefaultTags],
	);

	const loadTags = useCallback(async () => {
		tagStore.getState().setIsLoading(true);
		tagStore.getState().setErrorMessage(null);

		try {
			const result = await tagService.listTags();
			tagStore.getState().setTags(result.tags);
		} catch (error) {
			const message =
				error instanceof Error
					? error.message
					: "Não foi possível carregar as categorias.";
			tagStore.getState().setErrorMessage(message);
		} finally {
			tagStore.getState().setIsLoading(false);
		}
	}, []);

	useFocusEffect(
		useCallback(() => {
			const { tags: currentTags, isLoading: loading } = tagStore.getState();
			if (loading || currentTags.length > 0) {
				return;
			}

			void loadTags();
		}, [loadTags]),
	);

	const removeTag = useCallback(
		async (tagName: string) => {
			const trimmed = tagName.trim();

			if (!trimmed || isMutating) {
				return;
			}

			tagStore.getState().setIsMutating(true);
			tagStore.getState().setErrorMessage(null);

			const isDefault = isDefaultTagName(trimmed);
			const existsOnApi = tags.some(
				(tag) => tag.trim().toLowerCase() === trimmed.toLowerCase(),
			);

			try {
				if (isDefault) {
					tagStore.getState().hideDefaultTag(trimmed);
				}

				if (!isDefault || existsOnApi) {
					await tagService.deleteTag({ tag: trimmed });
					await loadTags();
				}
			} catch (error) {
				if (isDefault && !existsOnApi) {
					return;
				}

				const message =
					error instanceof Error
						? error.message
						: "Não foi possível remover a categoria.";
				tagStore.getState().setErrorMessage(message);

				if (isDefault) {
					tagStore.getState().restoreDefaultTag(trimmed);
				}
			} finally {
				tagStore.getState().setIsMutating(false);
			}
		},
		[isMutating, loadTags, tags],
	);

	return {
		defaultTags,
		customTags,
		isLoading,
		isMutating,
		errorMessage,
		removeTag,
		reloadTags: loadTags,
	};
}
