import { create } from "zustand";

import { setAccessToken } from "@services/api";
import { chatMessagesStore } from "@store/chatMessagesStore";
import { pendingBiometricStore } from "@store/pendingBiometricStore";
import { sessionCredentialsStore } from "@store/sessionCredentialsStore";
import { tagStore } from "@store/tagStore";
import { userStore } from "@store/userStore";
import { cancelAllContasDueNotifications } from "@utils/contasDueOsNotification";
import { cancelAllMonthStartNotifications } from "@utils/monthStartOsNotification";

export type AppInitialRoute =
	| "appTabNavigator"
	| "enableBiometric"
	| "registerFinancial"
	| "forceChangePassword";

type TSessionStore = {
	isAuthenticated: boolean;
	initialAppRoute: AppInitialRoute;
	signIn: (initialAppRoute?: AppInitialRoute) => void;
	signOut: () => void;
};

export const sessionStore = create<TSessionStore>((set) => ({
	isAuthenticated: false,
	initialAppRoute: "appTabNavigator",
	signIn: (initialAppRoute = "appTabNavigator") =>
		set(() => ({
			isAuthenticated: true,
			initialAppRoute,
		})),
	signOut: () => {
		setAccessToken(null);
		pendingBiometricStore.getState().clearPending();
		sessionCredentialsStore.getState().clear();
		userStore.getState().clearUser();
		tagStore.getState().clearTags();
		chatMessagesStore.getState().reset();
		void cancelAllContasDueNotifications();
		void cancelAllMonthStartNotifications();
		set(() => ({
			isAuthenticated: false,
			initialAppRoute: "appTabNavigator",
		}));
	},
}));
