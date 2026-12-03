import { create } from "zustand";

export type TabPageId = "chat" | "gastos" | "contas" | "financas" | "user";

/** Ordem visual da tab bar, da esquerda para a direita. */
export const TAB_PAGE_ORDER: TabPageId[] = [
	"chat",
	"gastos",
	"contas",
	"financas",
	"user",
];

type TTabPageStore = {
	activePage: TabPageId;
	pendingPage: TabPageId | null;
	/** Sobe só quando a tab bar pede troca (dispara o scroll animado). */
	requestId: number;
	requestPage: (page: TabPageId) => void;
	/** Posiciona sem animação, antes de a tab bar montar. */
	showPage: (page: TabPageId) => void;
	/** Sincroniza após swipe — sem reanimar. */
	syncPage: (page: TabPageId) => void;
	setPendingPage: (page: TabPageId | null) => void;
	consumePendingPage: () => TabPageId | null;
};

export const tabPageStore = create<TTabPageStore>((set, get) => ({
	activePage: "gastos",
	pendingPage: null,
	requestId: 0,
	requestPage: (page) =>
		set((state) => ({
			activePage: page,
			requestId: state.requestId + 1,
		})),
	showPage: (page) => set({ activePage: page, requestId: 0 }),
	syncPage: (page) =>
		set((state) => (state.activePage === page ? state : { activePage: page })),
	setPendingPage: (page) => set({ pendingPage: page }),
	consumePendingPage: () => {
		const target = get().pendingPage;
		if (target !== null) {
			set({ pendingPage: null });
		}
		return target;
	},
}));

export function getTabPageIndex(page: TabPageId): number {
	return TAB_PAGE_ORDER.indexOf(page);
}
