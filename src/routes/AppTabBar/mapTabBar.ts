import type { IconName } from "@components/Icon";

import type { TabPageId } from "@store/tabPageStore";

export type TabBarItem = {
	id: TabPageId;
	icon: IconName;
	accessibilityLabel: string;
};

/** Chat, Transações, Contas, Usuário — da esquerda para a direita. */
export const tabBarItems: TabBarItem[] = [
	{
		id: "chat",
		icon: "MessageCircle",
		accessibilityLabel: "Chat",
	},
	{
		id: "gastos",
		icon: "CircleDollarSign",
		accessibilityLabel: "Transações",
	},
	{
		id: "contas",
		icon: "Calendar",
		accessibilityLabel: "Contas",
	},
	{
		id: "user",
		icon: "User",
		accessibilityLabel: "Usuário",
	},
];
