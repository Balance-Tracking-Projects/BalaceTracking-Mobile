import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert } from "react-native";

import { userService } from "@services/user.service";
import { userStore } from "@store/userStore";
import {
	currencyDigitsToNumber,
	extractCurrencyDigits,
	formatCurrencyFromDigits,
} from "@utils/currencyInput";

function formatCurrency(value?: number): string {
	if (value === undefined) {
		return "—";
	}

	return new Intl.NumberFormat("pt-BR", {
		style: "currency",
		currency: "BRL",
	}).format(value);
}

export function useFinances() {
	const salary = userStore((state) => state.salary);
	const balance = userStore((state) => state.balance);

	const [isLoading, setIsLoading] = useState(true);
	const [isSaving, setIsSaving] = useState(false);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);
	const [editingField, setEditingField] = useState<"balance" | "salary" | null>(
		null,
	);
	const [draftDigits, setDraftDigits] = useState("");

	const load = useCallback(async () => {
		setIsLoading(true);
		setErrorMessage(null);

		try {
			const financial = await userService.getFinancial();
			if (financial) {
				userStore
					.getState()
					.setFinancial(financial.salary ?? 0, financial.balance ?? 0);
			}
		} catch (error) {
			setErrorMessage(
				error instanceof Error
					? error.message
					: "Não foi possível carregar os dados financeiros.",
			);
		} finally {
			setIsLoading(false);
		}
	}, []);

	useEffect(() => {
		void load();
	}, [load]);

	const balanceLabel = useMemo(() => formatCurrency(balance), [balance]);
	const salaryLabel = useMemo(() => formatCurrency(salary), [salary]);
	const draftDisplay = useMemo(
		() => (draftDigits ? formatCurrencyFromDigits(draftDigits) : ""),
		[draftDigits],
	);

	const openEdit = useCallback(
		(field: "balance" | "salary") => {
			const current = field === "balance" ? balance : salary;
			setEditingField(field);
			setDraftDigits(
				current !== undefined ? String(Math.round(current * 100)) : "",
			);
			setErrorMessage(null);
		},
		[balance, salary],
	);

	const closeEdit = useCallback(() => {
		if (isSaving) {
			return;
		}
		setEditingField(null);
		setDraftDigits("");
	}, [isSaving]);

	const setDraft = useCallback((value: string) => {
		setDraftDigits(extractCurrencyDigits(value));
	}, []);

	const saveEdit = useCallback(async () => {
		if (!editingField || isSaving) {
			return;
		}

		const nextValue = currencyDigitsToNumber(draftDigits);
		if (nextValue < 0) {
			Alert.alert("Valor inválido", "Informe um valor válido.");
			return;
		}

		const nextSalary = editingField === "salary" ? nextValue : (salary ?? 0);
		const nextBalance = editingField === "balance" ? nextValue : (balance ?? 0);

		setIsSaving(true);
		setErrorMessage(null);

		try {
			await userService.updateFinancial(
				editingField === "salary"
					? { salary: nextSalary }
					: { balance: nextBalance },
			);
			userStore.getState().setFinancial(nextSalary, nextBalance);
			setEditingField(null);
			setDraftDigits("");
		} catch (error) {
			setErrorMessage(
				error instanceof Error
					? error.message
					: "Não foi possível salvar os dados.",
			);
		} finally {
			setIsSaving(false);
		}
	}, [balance, draftDigits, editingField, isSaving, salary]);

	return {
		isLoading,
		isSaving,
		errorMessage,
		balanceLabel,
		salaryLabel,
		editingField,
		draftDisplay,
		openEdit,
		closeEdit,
		setDraft,
		saveEdit,
		reload: load,
	};
}
