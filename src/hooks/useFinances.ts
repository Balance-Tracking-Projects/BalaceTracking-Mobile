import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert } from "react-native";

import type {
	CreateGoalInput,
	CustomerGoal,
	FinancialProjectionMonth,
	FinancialSummary,
	PreviousMonthBalance,
	UpdateGoalInput,
} from "@domain/finances";
import { goalsService } from "@services/goals.service";
import { userService } from "@services/user.service";
import { dataSyncStore } from "@store/dataSyncStore";
import { userStore } from "@store/userStore";
import { formatBrlCurrency } from "@utils/formatters";
import {
	acknowledgeMonthClosing,
	getCurrentYearMonth,
	isFirstDayOfMonth,
	isMonthClosingAcknowledged,
} from "@utils/monthClosingNotification";
import { cancelCurrentMonthStartNotification } from "@utils/monthStartOsNotification";

function formatCurrency(value?: number): string {
	if (value === undefined) {
		return "—";
	}

	return formatBrlCurrency(value);
}

function formatCompactCurrency(value: number): string {
	const abs = Math.abs(value);
	if (abs >= 1000) {
		const compact = abs / 1000;
		const label =
			compact % 1 === 0 ? `${compact.toFixed(0)}k` : `${compact.toFixed(1)}k`;
		return value < 0 ? `-R$ ${label}` : `R$ ${label}`;
	}
	return formatCurrency(value);
}

const EMPTY_SUMMARY: FinancialSummary = {
	balance: 0,
	salary: 0,
	monthlyFixedIncome: 0,
	totalMonthlyIncome: 0,
	monthlyFixedExpenses: 0,
	monthlyEstimatedVariableExpenses: 0,
	totalMonthlyExpenses: 0,
	monthlySurplus: 0,
	variableExpensesCount: 0,
};

export function useFinances() {
	const [summary, setSummary] = useState<FinancialSummary>(EMPTY_SUMMARY);
	const [goals, setGoals] = useState<CustomerGoal[]>([]);
	const [projection, setProjection] = useState<FinancialProjectionMonth[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [isRefreshing, setIsRefreshing] = useState(false);
	const [isSaving, setIsSaving] = useState(false);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);
	const [editingField, setEditingField] = useState<"balance" | "salary" | null>(
		null,
	);
	const [showMonthClosingNotification, setShowMonthClosingNotification] =
		useState(false);
	const [isMonthClosingModalOpen, setIsMonthClosingModalOpen] = useState(false);
	const [isLoadingMonthClosing, setIsLoadingMonthClosing] = useState(false);
	const [monthClosingData, setMonthClosingData] =
		useState<PreviousMonthBalance | null>(null);
	const [monthClosingError, setMonthClosingError] = useState<string | null>(
		null,
	);
	const monthClosingRequestIdRef = useRef(0);
	const lastLoadedAtRef = useRef(0);

	const refreshMonthClosingNotification = useCallback(async () => {
		if (!isFirstDayOfMonth()) {
			setShowMonthClosingNotification(false);
			return;
		}

		const acknowledged = await isMonthClosingAcknowledged(
			getCurrentYearMonth(),
			userStore.getState().id,
		);
		setShowMonthClosingNotification(!acknowledged);
	}, []);

	const load = useCallback(
		async (options?: { background?: boolean; minStaleMs?: number }) => {
			if (
				options?.minStaleMs &&
				lastLoadedAtRef.current > 0 &&
				Date.now() - lastLoadedAtRef.current < options.minStaleMs &&
				dataSyncStore.getState().financesInvalidatedAt <=
					lastLoadedAtRef.current
			) {
				return;
			}

			const background = options?.background === true;
			if (background) {
				setIsRefreshing(true);
			} else {
				setIsLoading(true);
			}
			setErrorMessage(null);
			void refreshMonthClosingNotification();

			try {
				const [nextSummary, nextGoals, nextProjection] = await Promise.all([
					userService.getFinancialSummary(),
					goalsService.listGoals(),
					userService.getFinancialProjection(12),
				]);

				setSummary(nextSummary);
				setGoals(nextGoals);
				setProjection(nextProjection);
				lastLoadedAtRef.current = Date.now();
				userStore
					.getState()
					.setFinancial(nextSummary.salary, nextSummary.balance);
			} catch (error) {
				setErrorMessage(
					error instanceof Error
						? error.message
						: "Não foi possível carregar os dados financeiros.",
				);
			} finally {
				setIsLoading(false);
				setIsRefreshing(false);
			}
		},
		[refreshMonthClosingNotification],
	);

	useEffect(() => {
		void load();
	}, [load]);

	const balanceLabel = useMemo(
		() => formatCurrency(summary.balance),
		[summary.balance],
	);
	const salaryLabel = useMemo(
		() => formatCurrency(summary.salary),
		[summary.salary],
	);
	const fixedExpensesLabel = useMemo(
		() => formatCurrency(summary.monthlyFixedExpenses),
		[summary.monthlyFixedExpenses],
	);
	const totalExpensesLabel = useMemo(
		() => formatCurrency(summary.totalMonthlyExpenses),
		[summary.totalMonthlyExpenses],
	);
	const surplusLabel = useMemo(() => {
		const value = summary.monthlySurplus;
		const formatted = formatCurrency(Math.abs(value));
		return value >= 0 ? `+${formatted}` : `-${formatted}`;
	}, [summary.monthlySurplus]);

	const openEdit = useCallback((field: "balance" | "salary") => {
		setEditingField(field);
		setErrorMessage(null);
	}, []);

	const closeEdit = useCallback(() => {
		if (isSaving) {
			return;
		}
		setEditingField(null);
	}, [isSaving]);

	const estimatedBalance = summary.balance + summary.monthlySurplus;

	const saveEdit = useCallback(
		async (
			field: "balance" | "salary",
			nextValue: number,
		): Promise<boolean> => {
			if (isSaving) {
				return false;
			}

			if (nextValue < 0) {
				Alert.alert("Valor inválido", "Informe um valor válido.");
				return false;
			}

			setIsSaving(true);
			setErrorMessage(null);

			try {
				await userService.updateFinancial(
					field === "salary" ? { salary: nextValue } : { balance: nextValue },
				);
				setEditingField(null);
				dataSyncStore.getState().invalidateContas();
				await load({ background: true });
				return true;
			} catch (error) {
				setErrorMessage(
					error instanceof Error
						? error.message
						: "Não foi possível salvar os dados.",
				);
				return false;
			} finally {
				setIsSaving(false);
			}
		},
		[isSaving, load],
	);

	const openMonthClosing = useCallback(async () => {
		const requestId = ++monthClosingRequestIdRef.current;
		setIsMonthClosingModalOpen(true);
		setIsLoadingMonthClosing(true);
		setMonthClosingError(null);
		setMonthClosingData(null);

		try {
			const result = await userService.getPreviousMonthBalance();
			if (requestId !== monthClosingRequestIdRef.current) {
				return;
			}

			if (result) {
				setMonthClosingData(result);
			} else {
				setMonthClosingError(
					"Não foi possível calcular o saldo do mês anterior.",
				);
			}
		} catch (error) {
			if (requestId !== monthClosingRequestIdRef.current) {
				return;
			}
			setMonthClosingError(
				error instanceof Error
					? error.message
					: "Não foi possível consultar o saldo do mês anterior.",
			);
		} finally {
			if (requestId === monthClosingRequestIdRef.current) {
				setIsLoadingMonthClosing(false);
			}
		}
	}, []);

	const closeMonthClosing = useCallback(() => {
		if (isSaving) {
			return;
		}
		monthClosingRequestIdRef.current += 1;
		setIsMonthClosingModalOpen(false);
		setIsLoadingMonthClosing(false);
		setMonthClosingData(null);
		setMonthClosingError(null);
	}, [isSaving]);

	const confirmMonthClosing = useCallback(
		async (nextValue: number): Promise<boolean> => {
			if (isSaving || isLoadingMonthClosing) {
				return false;
			}

			if (nextValue < 0) {
				Alert.alert("Valor inválido", "Informe um valor válido.");
				return false;
			}

			setIsSaving(true);
			setErrorMessage(null);
			setMonthClosingError(null);

			try {
				await userService.updateFinancial({ balance: nextValue });
				const currentMonth = getCurrentYearMonth();
				await acknowledgeMonthClosing(currentMonth, userStore.getState().id);
				void cancelCurrentMonthStartNotification(currentMonth);
				setShowMonthClosingNotification(false);
				setIsMonthClosingModalOpen(false);
				setMonthClosingData(null);
				dataSyncStore.getState().invalidateContas();
				await load({ background: true });
				return true;
			} catch (error) {
				const message =
					error instanceof Error
						? error.message
						: "Não foi possível salvar os dados.";
				setMonthClosingError(message);
				setErrorMessage(message);
				return false;
			} finally {
				setIsSaving(false);
			}
		},
		[isLoadingMonthClosing, isSaving, load],
	);

	const createGoal = useCallback(
		async (input: CreateGoalInput) => {
			setIsSaving(true);
			setErrorMessage(null);
			try {
				await goalsService.createGoal(input);
				await load({ background: true });
			} catch (error) {
				const message =
					error instanceof Error
						? error.message
						: "Não foi possível criar a meta.";
				setErrorMessage(message);
				throw error;
			} finally {
				setIsSaving(false);
			}
		},
		[load],
	);

	const updateGoal = useCallback(
		async (id: string, input: UpdateGoalInput) => {
			setIsSaving(true);
			setErrorMessage(null);
			try {
				await goalsService.updateGoal(id, input);
				await load({ background: true });
			} catch (error) {
				const message =
					error instanceof Error
						? error.message
						: "Não foi possível atualizar a meta.";
				setErrorMessage(message);
				throw error;
			} finally {
				setIsSaving(false);
			}
		},
		[load],
	);

	const deleteGoal = useCallback(
		async (id: string) => {
			setIsSaving(true);
			setErrorMessage(null);
			try {
				await goalsService.deleteGoal(id);
				await load({ background: true });
			} catch (error) {
				const message =
					error instanceof Error
						? error.message
						: "Não foi possível remover a meta.";
				setErrorMessage(message);
				throw error;
			} finally {
				setIsSaving(false);
			}
		},
		[load],
	);

	return {
		summary,
		goals,
		projection,
		isLoading,
		isRefreshing,
		isSaving,
		errorMessage,
		balanceLabel,
		salaryLabel,
		fixedExpensesLabel,
		totalExpensesLabel,
		surplusLabel,
		surplusPositive: summary.monthlySurplus >= 0,
		variableExpensesCount: summary.variableExpensesCount,
		hasEstimatedVariableExpenses: summary.monthlyEstimatedVariableExpenses > 0,
		estimatedBalance,
		editingField,
		openEdit,
		closeEdit,
		saveEdit,
		showMonthClosingNotification,
		isMonthClosingModalOpen,
		isLoadingMonthClosing,
		monthClosingData,
		monthClosingError,
		openMonthClosing,
		closeMonthClosing,
		confirmMonthClosing,
		createGoal,
		updateGoal,
		deleteGoal,
		reload: load,
		formatCurrency,
		formatCompactCurrency,
	};
}
