import { useCallback, useEffect, useMemo } from "react";
import Constants from "expo-constants";

import { userService } from "@services/user.service";
import { sessionStore } from "@store/sessionStore";
import { userStore } from "@store/userStore";

const MOCK_ENTRIES_COUNT = 0;
/** Placeholder até o login retornar `customer.salary` / `customer.balance`. */
const PLACEHOLDER_SALARY = 0;
const PLACEHOLDER_BALANCE = 0;
const MOCK_CURRENCY_LABEL = "BRL — Real";

function formatCurrency(value: number): string {
	return new Intl.NumberFormat("pt-BR", {
		style: "currency",
		currency: "BRL",
	}).format(value);
}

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
	const salary = userStore((state) => state.salary);
	const balance = userStore((state) => state.balance);

	const displayName = name.trim() || firstName.trim() || "Usuário";
	const initials = useMemo(
		() => buildInitials(name, firstName),
		[firstName, name],
	);

	const salaryValue = salary ?? PLACEHOLDER_SALARY;
	const balanceValue = balance ?? PLACEHOLDER_BALANCE;

	const monthlyBudgetLabel = formatCurrency(salaryValue);
	const accountBalanceLabel = formatCurrency(balanceValue);

	const appVersion =
		Constants.expoConfig?.version ??
		Constants.nativeAppVersion ??
		"1.0.0";
	const version = `Beta ${appVersion}`;

	useEffect(() => {
		let active = true;

		void userService
			.getFinancial()
			.then((financial) => {
				if (!active || !financial) {
					return;
				}
				userStore
					.getState()
					.setFinancial(financial.salary ?? 0, financial.balance ?? 0);
			})
			.catch(() => undefined);

		return () => {
			active = false;
		};
	}, []);

	const signOut = useCallback(() => {
		sessionStore.getState().signOut();
	}, []);

	return {
		displayName,
		email,
		initials,
		currencyLabel: MOCK_CURRENCY_LABEL,
		monthlyBudgetLabel,
		accountBalanceLabel,
		version,
		entriesCount: MOCK_ENTRIES_COUNT,
		signOut,
	};
}
