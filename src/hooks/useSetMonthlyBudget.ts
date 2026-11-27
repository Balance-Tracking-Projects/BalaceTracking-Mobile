import { useCallback, useEffect, useMemo, useState } from "react";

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
	const [suggestedBudget, setSuggestedBudget] = useState<number | undefined>();
	const [isLoadingSuggestion, setIsLoadingSuggestion] = useState(true);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [errorMessage, setErrorMessage] = useState("");

	useEffect(() => {
		let cancelled = false;
		setIsLoadingSuggestion(true);

		void userService
			.getFinancial()
			.then((financial) => {
				if (cancelled) {
					return;
				}

				const suggested = financial?.defaultMonthlyBudget;
				if (suggested && suggested > 0) {
					setSuggestedBudget(suggested);
				}
			})
			.catch(() => undefined)
			.finally(() => {
				if (!cancelled) {
					setIsLoadingSuggestion(false);
				}
			});

		return () => {
			cancelled = true;
		};
	}, []);

	const budgetDisplay = useMemo(
		() => (digits ? formatCurrencyFromDigits(digits) : ""),
		[digits],
	);
	const suggestedDisplay = useMemo(
		() =>
			suggestedBudget
				? new Intl.NumberFormat("pt-BR", {
						style: "currency",
						currency: "BRL",
					}).format(suggestedBudget)
				: undefined,
		[suggestedBudget],
	);
	const budget = currencyDigitsToNumber(digits);
	const canSubmit = digits.length > 0 && budget > 0 && !isSubmitting;

	const setBudget = useCallback((value: string) => {
		setErrorMessage("");
		setDigits(extractCurrencyDigits(value));
	}, []);

	const applySuggestedBudget = useCallback(() => {
		if (!suggestedBudget) {
			return;
		}

		setErrorMessage("");
		setDigits(budgetToDigits(suggestedBudget));
	}, [suggestedBudget]);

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
		suggestedDisplay,
		isLoadingSuggestion,
		isSubmitting,
		errorMessage,
		canSubmit,
		setBudget,
		applySuggestedBudget,
		submit,
	};
}
