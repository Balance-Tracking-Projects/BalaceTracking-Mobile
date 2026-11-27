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

function formatCurrency(value: number): string {
	return new Intl.NumberFormat("pt-BR", {
		style: "currency",
		currency: "BRL",
	}).format(value);
}

function periodToYearMonth(month: number, year: number): string {
	return `${year}-${String(month).padStart(2, "0")}`;
}

export function useConfirmTransaction({
	entry,
	month,
	year,
	onSuccess,
}: UseConfirmTransactionParams) {
	const isVariable = entry.amountType === "VARIABLE";
	const [amountDigits, setAmountDigits] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);

	const amountDisplay = useMemo(
		() => (amountDigits ? formatCurrencyFromDigits(amountDigits) : ""),
		[amountDigits],
	);

	const fixedAmountLabel = useMemo(
		() => formatCurrency(entry.price),
		[entry.price],
	);

	const setAmount = useCallback((value: string) => {
		setErrorMessage(null);
		setAmountDigits(extractCurrencyDigits(value));
	}, []);

	const canSubmit = useMemo(() => {
		if (isSubmitting) {
			return false;
		}
		if (!entry.recurringTransactionId?.trim()) {
			return false;
		}
		if (isVariable) {
			return currencyDigitsToNumber(amountDigits) > 0;
		}
		return entry.price > 0;
	}, [
		amountDigits,
		entry.price,
		entry.recurringTransactionId,
		isSubmitting,
		isVariable,
	]);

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

		const amount = isVariable
			? currencyDigitsToNumber(amountDigits)
			: entry.price;

		if (amount <= 0) {
			Alert.alert("Valor inválido", "Informe um valor válido.");
			return;
		}

		const referenceMonth =
			entry.recurringReferenceMonth ??
			periodToYearMonth(month, year) ??
			toYearMonth();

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
		entry.price,
		entry.recurringReferenceMonth,
		entry.recurringTransactionId,
		isVariable,
		month,
		onSuccess,
		year,
	]);

	return {
		isVariable,
		amountDisplay,
		fixedAmountLabel,
		isSubmitting,
		errorMessage,
		canSubmit,
		setAmount,
		submit,
		title: entry.title,
		category: entry.tags[0]?.trim() || "Outros",
		plannedDate: entry.recurringPlannedDate ?? entry.spentDate,
	};
}
