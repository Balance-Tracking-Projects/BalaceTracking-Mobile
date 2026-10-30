import { create } from "zustand";

type TTagStore = {
	tags: string[];
	removedDefaultTags: string[];
	isLoading: boolean;
	isMutating: boolean;
	errorMessage: string | null;
	setTags: (tags: string[]) => void;
	hideDefaultTag: (tagName: string) => void;
	restoreDefaultTag: (tagName: string) => void;
	setIsLoading: (isLoading: boolean) => void;
	setIsMutating: (isMutating: boolean) => void;
	setErrorMessage: (errorMessage: string | null) => void;
	clearTags: () => void;
};

const INITIAL_STATE = {
	tags: [] as string[],
	removedDefaultTags: [] as string[],
	isLoading: false,
	isMutating: false,
	errorMessage: null as string | null,
};

function normalizeTagKey(tagName: string): string {
	return tagName.trim().toLowerCase();
}

export const tagStore = create<TTagStore>((set) => ({
	...INITIAL_STATE,
	setTags: (tags) =>
		set(() => {
			const seen = new Set<string>();
			const deduped: string[] = [];

			for (const tag of tags) {
				const trimmed = tag.trim();
				const key = trimmed.toLowerCase();
				if (!trimmed || seen.has(key)) {
					continue;
				}
				seen.add(key);
				deduped.push(trimmed);
			}

			return { tags: deduped, errorMessage: null };
		}),
	hideDefaultTag: (tagName) =>
		set((state) => {
			const key = normalizeTagKey(tagName);

			if (!key || state.removedDefaultTags.some((tag) => normalizeTagKey(tag) === key)) {
				return state;
			}

			return {
				removedDefaultTags: [...state.removedDefaultTags, tagName.trim()],
			};
		}),
	restoreDefaultTag: (tagName) =>
		set((state) => {
			const key = normalizeTagKey(tagName);

			return {
				removedDefaultTags: state.removedDefaultTags.filter(
					(tag) => normalizeTagKey(tag) !== key,
				),
			};
		}),
	setIsLoading: (isLoading) => set(() => ({ isLoading })),
	setIsMutating: (isMutating) => set(() => ({ isMutating })),
	setErrorMessage: (errorMessage) => set(() => ({ errorMessage })),
	clearTags: () => set(() => ({ ...INITIAL_STATE })),
}));
