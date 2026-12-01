import { useCallback, useMemo, useState } from "react";
import { Alert } from "react-native";

import type { MonthlyCostItem } from "@domain/chat";
import { recurringService } from "@services/recurring.service";
import {
	currencyDigitsToNumber,
	extractCurrencyDigits,
	formatCurrencyFromDigits,
} from "@utils/currencyInput";
import { toYearMonth } from "@utils/parseApiDateTime";

type UseConfirmTransactionParams = {
	entry: MonthlyCostItem;
	month: number;
	year: number;
	onSuccess?: () => void;
};

function periodToYearMonth(month: number, year: number): string {
	return `${year}-${String(month).padStart(2, "0")}`;
}

function yearMonthToParts(value: string): { month: number; year: number } | null {
	const match = /^(\d{4})-(\d{2})$/.exec(value.trim());
	if (!match) {
		return null;
	}
	const year = Number(match[1]);
	const month = Number(match[2]);
	if (!year || month < 1 || month > 12) {
		return null;
	}
	return { year, month };
}

export function useConfirmTransaction({
	entry,
	month,
	year,
	onSuccess,
}: UseConfirmTransactionParams) {
	const isVariable = entry.amountType === "VARIABLE";
	const initialAmountDigits =
		entry.price > 0 ? String(Math.round(entry.price * 100)) : "";
	const [amountDigits, setAmountDigits] = useState(initialAmountDigits);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);

	const initialSelected = useMemo(() => {
		const fromEntry = entry.recurringReferenceMonth
			? yearMonthToParts(entry.recurringReferenceMonth)
			: null;
		if (fromEntry) {
			return fromEntry;
		}
		if (month >= 1 && month <= 12 && year > 0) {
			return { month, year };
		}
		const now = new Date();
		return { month: now.getMonth() + 1, year: now.getFullYear() };
	}, [entry.recurringReferenceMonth, month, year]);

	const [selectedMonth, setSelectedMonth] = useState(initialSelected.month);
	const [selectedYear, setSelectedYear] = useState(initialSelected.year);

	const amountDisplay = useMemo(
		() => (amountDigits ? formatCurrencyFromDigits(amountDigits) : ""),
		[amountDigits],
	);

	const setAmount = useCallback((value: string) => {
		setErrorMessage(null);
		setAmountDigits(extractCurrencyDigits(value));
	}, []);

	const setSelectedPeriod = useCallback((nextMonth: number, nextYear: number) => {
		setSelectedMonth(nextMonth);
		setSelectedYear(nextYear);
		setErrorMessage(null);
	}, []);

	const canSubmit = useMemo(() => {
		if (isSubmitting) {
			return false;
		}
		if (!entry.recurringTransactionId?.trim()) {
			return false;
		}
		return currencyDigitsToNumber(amountDigits) > 0;
	}, [amountDigits, entry.recurringTransactionId, isSubmitting]);

	const submit = useCallback(async () => {
		if (!canSubmit) {
			return;
		}

		const recurringId = entry.recurringTransactionId?.trim();
		if (!recurringId) {
			Alert.alert(
				"Conta inválida",
				"Não foi possível identificar a conta recorrente.",
			);
			return;
		}

		const amount = currencyDigitsToNumber(amountDigits);

		if (amount <= 0) {
			Alert.alert("Valor inválido", "Informe um valor válido.");
			return;
		}

		const referenceMonth =
			periodToYearMonth(selectedMonth, selectedYear) || toYearMonth();

		setIsSubmitting(true);
		setErrorMessage(null);

		try {
			await recurringService.completeRecurring({
				id: recurringId,
				month: referenceMonth,
				amount,
			});
			onSuccess?.();
		} catch (error) {
			setErrorMessage(
				error instanceof Error
					? error.message
					: "Não foi possível confirmar a transação.",
			);
		} finally {
			setIsSubmitting(false);
		}
	}, [
		amountDigits,
		canSubmit,
		entry.recurringTransactionId,
		onSuccess,
		selectedMonth,
		selectedYear,
	]);

	return {
		isVariable,
		amountDisplay,
		isSubmitting,
		errorMessage,
		canSubmit,
		setAmount,
		submit,
		title: entry.title,
		category: entry.tags[0]?.trim() || "Outros",
		selectedMonth,
		selectedYear,
		setSelectedPeriod,
	};
}
