import { create } from "zustand";

export type EntryHighlightTarget = {
	entryId?: string;
	recurringId?: string;
};

type EntryHighlightStore = {
	entryId: string | null;
	recurringId: string | null;
	requestId: number;
	/** Dispara navegação + scroll/destaque em Lançamentos. */
	requestHighlight: (target: EntryHighlightTarget) => void;
	clear: () => void;
};

export const entryHighlightStore = create<EntryHighlightStore>((set) => ({
	entryId: null,
	recurringId: null,
	requestId: 0,
	requestHighlight: (target) =>
		set((state) => ({
			entryId: target.entryId?.trim() || null,
			recurringId: target.recurringId?.trim() || null,
			requestId: state.requestId + 1,
		})),
	clear: () =>
		set({
			entryId: null,
			recurringId: null,
		}),
}));
