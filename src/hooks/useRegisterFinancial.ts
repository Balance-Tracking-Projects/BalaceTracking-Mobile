import { useCallback, useMemo, useState } from "react";

import { userService } from "@services/user.service";
import { userStore } from "@store/userStore";
import {
	currencyDigitsToNumber,
	extractCurrencyDigits,
	formatCurrencyFromDigits,
} from "@utils/currencyInput";

type UseRegisterFinancialParams = {
	onSuccess?: () => void;
};

export function useRegisterFinancial({
	onSuccess,
}: UseRegisterFinancialParams = {}) {
	const [salaryDigits, setSalaryDigits] = useState("");
	const [balanceDigits, setBalanceDigits] = useState("");
	const [budgetDigits, setBudgetDigits] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [errorMessage, setErrorMessage] = useState("");

	const salaryDisplay = useMemo(
		() => (salaryDigits ? formatCurrencyFromDigits(salaryDigits) : ""),
		[salaryDigits],
	);
	const balanceDisplay = useMemo(
		() => (balanceDigits ? formatCurrencyFromDigits(balanceDigits) : ""),
		[balanceDigits],
	);
	const budgetDisplay = useMemo(
		() => (budgetDigits ? formatCurrencyFromDigits(budgetDigits) : ""),
		[budgetDigits],
	);

	const salary = currencyDigitsToNumber(salaryDigits);
	const balance = currencyDigitsToNumber(balanceDigits);
	const defaultMonthlyBudget = currencyDigitsToNumber(budgetDigits);
	const canSubmit =
		salaryDigits.length > 0 &&
		balanceDigits.length > 0 &&
		budgetDigits.length > 0 &&
		salary > 0 &&
		defaultMonthlyBudget > 0 &&
		!isSubmitting;

	const setSalary = useCallback((value: string) => {
		setErrorMessage("");
		setSalaryDigits(extractCurrencyDigits(value));
	}, []);

	const setBalance = useCallback((value: string) => {
		setErrorMessage("");
		setBalanceDigits(extractCurrencyDigits(value));
	}, []);

	const setBudget = useCallback((value: string) => {
		setErrorMessage("");
		setBudgetDigits(extractCurrencyDigits(value));
	}, []);

	const submit = useCallback(async () => {
		if (!canSubmit) {
			return;
		}

		setErrorMessage("");
		setIsSubmitting(true);

		try {
			await userService.createFinancial({
				salary,
				balance,
				defaultMonthlyBudget,
			});
			userStore.getState().setFinancial(salary, balance);
			onSuccess?.();
		} catch (error) {
			const message =
				error instanceof Error
					? error.message
					: "Não foi possível salvar os dados financeiros.";
			setErrorMessage(message);
		} finally {
			setIsSubmitting(false);
		}
	}, [balance, canSubmit, defaultMonthlyBudget, onSuccess, salary]);

	return {
		salaryDisplay,
		balanceDisplay,
		budgetDisplay,
		isSubmitting,
		errorMessage,
		canSubmit,
		setSalary,
		setBalance,
		setBudget,
		submit,
	};
}
