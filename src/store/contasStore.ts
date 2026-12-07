import { create } from "zustand";

import type { FinancialSummary } from "@domain/finances";
import type { RecurringTransaction } from "@domain/recurring";

export type ContaListItem = RecurringTransaction & {
	paidThisMonth: boolean;
	isDueToday: boolean;
	isActiveThisMonth: boolean;
};

type TContasStore = {
	items: ContaListItem[];
	summary: FinancialSummary | null;
	isLoading: boolean;
	isRefreshing: boolean;
	isMutating: boolean;
	errorMessage: string | null;
	lastLoadedAt: number;
	setItems: (items: ContaListItem[]) => void;
	setSummary: (summary: FinancialSummary | null) => void;
	setIsLoading: (isLoading: boolean) => void;
	setIsRefreshing: (isRefreshing: boolean) => void;
	setIsMutating: (isMutating: boolean) => void;
	setErrorMessage: (errorMessage: string | null) => void;
	setLoadedData: (payload: {
		items: ContaListItem[];
		summary?: FinancialSummary | null;
		loadedAt: number;
	}) => void;
	reset: () => void;
};

const INITIAL_STATE = {
	items: [] as ContaListItem[],
	summary: null as FinancialSummary | null,
	isLoading: true,
	isRefreshing: false,
	isMutating: false,
	errorMessage: null as string | null,
	lastLoadedAt: 0,
};

export const contasStore = create<TContasStore>((set) => ({
	...INITIAL_STATE,
	setItems: (items) => set({ items }),
	setSummary: (summary) => set({ summary }),
	setIsLoading: (isLoading) => set({ isLoading }),
	setIsRefreshing: (isRefreshing) => set({ isRefreshing }),
	setIsMutating: (isMutating) => set({ isMutating }),
	setErrorMessage: (errorMessage) => set({ errorMessage }),
	setLoadedData: ({ items, summary, loadedAt }) =>
		set((state) => ({
			items,
			summary: summary ?? state.summary,
			lastLoadedAt: loadedAt,
		})),
	reset: () => set({ ...INITIAL_STATE }),
}));
