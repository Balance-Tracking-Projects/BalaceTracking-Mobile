import { useCallback, useMemo, useState } from "react";

import { userService } from "@services/user.service";
import {
	currencyDigitsToNumber,
	extractCurrencyDigits,
	formatCurrencyFromDigits,
} from "@utils/currencyInput";

type UseSetMonthlyBudgetParams = {
	month: number;
	year: number;
	initialBudget?: number;
	onSuccess?: () => void;
};

function budgetToDigits(budget?: number): string {
	if (!budget || budget <= 0) {
		return "";
	}

	return String(Math.round(budget * 100));
}

export function useSetMonthlyBudget({
	month,
	year,
	initialBudget,
	onSuccess,
}: UseSetMonthlyBudgetParams) {
	const [digits, setDigits] = useState(() => budgetToDigits(initialBudget));
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [errorMessage, setErrorMessage] = useState("");

	const budgetDisplay = useMemo(
		() => (digits ? formatCurrencyFromDigits(digits) : ""),
		[digits],
	);
	const budget = currencyDigitsToNumber(digits);
	const canSubmit = digits.length > 0 && budget > 0 && !isSubmitting;

	const setBudget = useCallback((value: string) => {
		setErrorMessage("");
		setDigits(extractCurrencyDigits(value));
	}, []);

	const submit = useCallback(async () => {
		if (!canSubmit) {
			return;
		}

		setErrorMessage("");
		setIsSubmitting(true);

		try {
			await userService.saveBudget({ month, year, budget });
			onSuccess?.();
		} catch (error) {
			const message =
				error instanceof Error
					? error.message
					: "Não foi possível salvar o orçamento.";
			setErrorMessage(message);
		} finally {
			setIsSubmitting(false);
		}
	}, [budget, canSubmit, month, onSuccess, year]);

	return {
		budgetDisplay,
		isSubmitting,
		errorMessage,
		canSubmit,
		setBudget,
		submit,
	};
}
