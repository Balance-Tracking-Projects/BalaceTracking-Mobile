import { create } from "zustand";

type TDataSyncStore = {
	costsInvalidatedAt: number;
	contasInvalidatedAt: number;
	financesInvalidatedAt: number;
	invalidateCosts: () => void;
	invalidateContas: () => void;
	invalidateFinances: () => void;
	invalidateAllFinancialData: () => void;
	reset: () => void;
};

const INITIAL_STATE = {
	costsInvalidatedAt: 0,
	contasInvalidatedAt: 0,
	financesInvalidatedAt: 0,
};

export const dataSyncStore = create<TDataSyncStore>((set) => ({
	...INITIAL_STATE,
	invalidateCosts: () => set({ costsInvalidatedAt: Date.now() }),
	invalidateContas: () => set({ contasInvalidatedAt: Date.now() }),
	invalidateFinances: () => set({ financesInvalidatedAt: Date.now() }),
	invalidateAllFinancialData: () => {
		const now = Date.now();
		set({
			costsInvalidatedAt: now,
			contasInvalidatedAt: now,
			financesInvalidatedAt: now,
		});
	},
	reset: () => set(INITIAL_STATE),
}));
