import type { IconName } from "@components/Icon";

import type { TabPageId } from "@store/tabPageStore";

export type TabBarItem = {
	id: TabPageId;
	icon: IconName;
	accessibilityLabel: string;
};

/** Perfil à esquerda, Gastos no centro, Chat à direita. */
export const tabBarItems: TabBarItem[] = [
	{
		id: "user",
		icon: "User",
		accessibilityLabel: "Perfil",
	},
	{
		id: "gastos",
		icon: "CircleDollarSign",
		accessibilityLabel: "Gastos",
	},
	{
		id: "chat",
		icon: "MessageCircle",
		accessibilityLabel: "Chat",
	},
];
