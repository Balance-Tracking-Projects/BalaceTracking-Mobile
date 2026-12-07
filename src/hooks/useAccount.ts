import { useCallback, useMemo } from "react";
import Constants from "expo-constants";

import { sessionStore } from "@store/sessionStore";
import { userStore } from "@store/userStore";

const APP_VERSION =
	Constants.expoConfig?.version ?? Constants.nativeAppVersion ?? "1.0.0";
const VERSION_LABEL = `Beta ${APP_VERSION}`;

function buildInitials(name: string, firstName: string): string {
	const parts = name.trim().split(/\s+/).filter(Boolean);

	if (parts.length >= 2) {
		return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
	}

	if (firstName.trim()) {
		return firstName.trim().slice(0, 2).toUpperCase();
	}

	return "BT";
}

export function useAccount() {
	const name = userStore((state) => state.name);
	const firstName = userStore((state) => state.firstName);
	const email = userStore((state) => state.email);

	const displayName = name.trim() || firstName.trim() || "Usuário";
	const initials = useMemo(
		() => buildInitials(name, firstName),
		[firstName, name],
	);

	const signOut = useCallback(() => {
		sessionStore.getState().signOut();
	}, []);

	return {
		displayName,
		email,
		initials,
		version: VERSION_LABEL,
		signOut,
	};
}
