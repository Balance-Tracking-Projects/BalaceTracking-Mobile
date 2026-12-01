import { useCallback, useEffect, useMemo, useState } from "react";

import { userService } from "@services/user.service";
import {
	currencyDigitsToNumber,
	extractCurrencyDigits,
	formatCurrencyFromDigits,
} from "@utils/currencyInput";

type UseDefaultMonthlyBudgetOptions = {
	onSuccess?: () => void;
};

export function useDefaultMonthlyBudget(
	options: UseDefaultMonthlyBudgetOptions = {},
) {
	const { onSuccess } = options;

	const [budgetDigits, setBudgetDigits] = useState("");
	const [isLoading, setIsLoading] = useState(true);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);

	const load = useCallback(async () => {
		setIsLoading(true);
		setErrorMessage(null);

		try {
			const financial = await userService.getFinancial();
			const value = financial?.defaultMonthlyBudget;
			setBudgetDigits(
				value !== undefined && value > 0
					? String(Math.round(value * 100))
					: "",
			);
		} catch (error) {
			setErrorMessage(
				error instanceof Error
					? error.message
					: "Não foi possível carregar o orçamento padrão.",
			);
		} finally {
			setIsLoading(false);
		}
	}, []);

	useEffect(() => {
		void load();
	}, [load]);

	const budgetDisplay = useMemo(
		() => (budgetDigits ? formatCurrencyFromDigits(budgetDigits) : ""),
		[budgetDigits],
	);

	const defaultMonthlyBudget = currencyDigitsToNumber(budgetDigits);
	const canSubmit = defaultMonthlyBudget > 0 && !isSubmitting && !isLoading;

	const setBudget = useCallback((text: string) => {
		setBudgetDigits(extractCurrencyDigits(text));
		setErrorMessage(null);
	}, []);

	const submit = useCallback(async () => {
		if (!canSubmit) {
			return;
		}

		setIsSubmitting(true);
		setErrorMessage(null);

		try {
			await userService.updateFinancial({ defaultMonthlyBudget });
			onSuccess?.();
		} catch (error) {
			setErrorMessage(
				error instanceof Error
					? error.message
					: "Não foi possível salvar o orçamento padrão.",
			);
		} finally {
			setIsSubmitting(false);
		}
	}, [canSubmit, defaultMonthlyBudget, onSuccess]);

	return {
		budgetDisplay,
		isLoading,
		isSubmitting,
		errorMessage,
		canSubmit,
		setBudget,
		submit,
	};
}
