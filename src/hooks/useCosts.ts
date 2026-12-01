import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type {
	AnnualExpenseMetrics,
	MonthlyCostItem,
	UpdateTransactionInput,
} from "@domain/chat";
import { chatService } from "@services/chat.service";
import { userService } from "@services/user.service";

export type CostPeriodMode = "month" | "year";

export type CostCategorySummary = {
	name: string;
	total: number;
	items: MonthlyCostItem[];
};

function formatCurrency(value: number): string {
	return new Intl.NumberFormat("pt-BR", {
		style: "currency",
		currency: "BRL",
	}).format(value);
}

function formatPeriodLabel(month: number, year: number, mode: CostPeriodMode): string {
	if (mode === "year") {
		return String(year);
	}

	const date = new Date(year, month - 1, 1);
	const monthLabel = new Intl.DateTimeFormat("pt-BR", { month: "short" })
		.format(date)
		.replace(".", "");
	const capitalized =
		monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1);

	return `${capitalized} ${year}`;
}

function buildCategorySummaries(items: MonthlyCostItem[]): CostCategorySummary[] {
	const byCategory = new Map<string, MonthlyCostItem[]>();

	for (const item of items) {
		const name = item.tags[0]?.trim() || "Outros";
		const current = byCategory.get(name) ?? [];
		current.push(item);
		byCategory.set(name, current);
	}

	return [...byCategory.entries()]
		.map(([name, categoryItems]) => ({
			name,
			total: categoryItems.reduce((sum, item) => sum + item.price, 0),
			items: [...categoryItems].sort((left, right) => right.price - left.price),
		}))
		.sort((left, right) => right.total - left.total);
}

export function useCosts() {
	const loadRequestIdRef = useRef(0);

	/** Sempre inicia no mês/ano corrente (GET /cost do período mais recente). */
	const [mode, setMode] = useState<CostPeriodMode>("month");
	const [month, setMonth] = useState(() => new Date().getMonth() + 1);
	const [year, setYear] = useState(() => new Date().getFullYear());
	const [items, setItems] = useState<MonthlyCostItem[]>([]);
	const [monthlyTotalExpense, setMonthlyTotalExpense] = useState<
		number | undefined
	>();
	const [monthlyTotalIncome, setMonthlyTotalIncome] = useState<
		number | undefined
	>();
	const [monthlyTotalPlannedExpense, setMonthlyTotalPlannedExpense] = useState<
		number | undefined
	>();
	const [rankCategories, setRankCategories] = useState<CostCategorySummary[] | null>(
		null,
	);
	const [annualMetrics, setAnnualMetrics] = useState<AnnualExpenseMetrics | null>(
		null,
	);
	const [periodBudget, setPeriodBudget] = useState<number | undefined>();
	/** Começa em loading para nunca flashar conteúdo ao montar/entrar em Gastos. */
	const [isLoading, setIsLoading] = useState(true);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);

	const loadCosts = useCallback(
		async (
			targetMode: CostPeriodMode,
			targetMonth: number,
			targetYear: number,
			options?: { background?: boolean },
		) => {
		const requestId = loadRequestIdRef.current + 1;
		loadRequestIdRef.current = requestId;
		const background = options?.background === true;

		if (!background) {
			setIsLoading(true);
			setItems([]);
			setMonthlyTotalExpense(undefined);
			setMonthlyTotalIncome(undefined);
			setMonthlyTotalPlannedExpense(undefined);
			setRankCategories(null);
			setAnnualMetrics(null);
			setPeriodBudget(undefined);
		}
		setErrorMessage(null);

		try {
			const result =
				targetMode === "year"
					? await chatService.listCostsByYear(targetYear)
					: await chatService.listCostsByMonth(targetMonth, targetYear);

			let nextRank: CostCategorySummary[] | null = null;
			let nextBudget: number | undefined;

			if (targetMode === "month") {
				const [rankResult, budgetResult] = await Promise.allSettled([
					chatService.listMonthlyRank(targetMonth, targetYear),
					userService.getBudget(targetMonth, targetYear),
				]);

				if (
					rankResult.status === "fulfilled" &&
					rankResult.value.length > 0
				) {
					const localByCategory = buildCategorySummaries(result.items);
					nextRank = rankResult.value.map((category) => {
						const localItems =
							localByCategory.find((entry) => entry.name === category.name)
								?.items ?? [];

						return {
							name: category.name,
							total: category.total,
							items: (category.items.length > 0
								? category.items
								: localItems
							).slice(0, 3),
						};
					});
				}

				if (
					budgetResult.status === "fulfilled" &&
					budgetResult.value &&
					budgetResult.value.budget > 0
				) {
					nextBudget = budgetResult.value.budget;
				}
			}

			if (requestId !== loadRequestIdRef.current) {
				return;
			}

			setItems(result.items);
			setMonthlyTotalExpense(
				targetMode === "month" ? result.totalExpense : undefined,
			);
			setMonthlyTotalIncome(
				targetMode === "month" ? result.totalIncome : undefined,
			);
			setMonthlyTotalPlannedExpense(
				targetMode === "month" ? result.totalPlannedExpense : undefined,
			);
			setAnnualMetrics(targetMode === "year" ? result.annual ?? null : null);
			setRankCategories(
				targetMode === "year" && result.categories && result.categories.length > 0
					? result.categories
					: nextRank,
			);
			setPeriodBudget(nextBudget);
			setIsLoading(false);
		} catch (error) {
			if (requestId !== loadRequestIdRef.current) {
				return;
			}

			const message =
				error instanceof Error
					? error.message
					: "Não foi possível carregar os gastos.";
			setErrorMessage(message);
			if (!background) {
				setItems([]);
				setMonthlyTotalExpense(undefined);
				setMonthlyTotalPlannedExpense(undefined);
				setAnnualMetrics(null);
			}
			setIsLoading(false);
		}
	},
		[],
	);

	/** Recarrega o período (aba/highlight/pull) sem desmontar a UI. */
	const reload = useCallback(
		async (options?: { background?: boolean }) => {
			await loadCosts(mode, month, year, {
				background: options?.background ?? true,
			});
		},
		[loadCosts, mode, month, year],
	);

	const reloadBudget = useCallback(async () => {
		if (mode !== "month") {
			return;
		}

		try {
			const budget = await userService.getBudget(month, year);
			setPeriodBudget(
				budget && budget.budget > 0 ? budget.budget : undefined,
			);
		} catch {
			/* mantém orçamento atual em falha de rede */
		}
	}, [mode, month, year]);

	/** Monta a tela / troca período. */
	useEffect(() => {
		void loadCosts(mode, month, year);
	}, [loadCosts, mode, month, year]);

	const goToPreviousPeriod = useCallback(() => {
		if (mode === "year") {
			setYear((current) => current - 1);
			return;
		}

		setMonth((current) => {
			if (current <= 1) {
				setYear((currentYear) => currentYear - 1);
				return 12;
			}

			return current - 1;
		});
	}, [mode]);

	const goToNextPeriod = useCallback(() => {
		if (mode === "year") {
			setYear((current) => current + 1);
			return;
		}

		setMonth((current) => {
			if (current >= 12) {
				setYear((currentYear) => currentYear + 1);
				return 1;
			}

			return current + 1;
		});
	}, [mode]);

	const totalSpent = useMemo(() => {
		if (mode === "year" && annualMetrics) {
			return annualMetrics.totalExpense;
		}

		if (typeof monthlyTotalExpense === "number") {
			return monthlyTotalExpense;
		}

		const spent = items
			.filter(
				(item) =>
					item.type !== "INCOME" &&
					item.status !== "PLANNED",
			)
			.reduce((sum, item) => sum + item.price, 0);

		if (spent > 0 || !rankCategories || rankCategories.length === 0) {
			return spent;
		}

		return rankCategories.reduce((sum, category) => sum + category.total, 0);
	}, [annualMetrics, items, mode, monthlyTotalExpense, rankCategories]);

	const budgetLimit = periodBudget && periodBudget > 0 ? periodBudget : undefined;
	const budgetProgress =
		budgetLimit && budgetLimit > 0
			? Math.min(totalSpent / budgetLimit, 1)
			: 0;
	const budgetPercentLabel = budgetLimit
		? `${Math.round(budgetProgress * 100)}%`
		: undefined;

	const categories = useMemo(
		() => rankCategories ?? buildCategorySummaries(items),
		[items, rankCategories],
	);

	const totalPlannedExpense = useMemo(() => {
		if (mode !== "month") {
			return undefined;
		}
		if (typeof monthlyTotalPlannedExpense === "number") {
			return monthlyTotalPlannedExpense;
		}
		const planned = items
			.filter(
				(item) => item.status === "PLANNED" && item.type !== "INCOME",
			)
			.reduce((sum, item) => sum + item.price, 0);
		return planned > 0 ? planned : undefined;
	}, [items, mode, monthlyTotalPlannedExpense]);

	const totalIncome = useMemo(() => {
		if (mode !== "month") {
			return undefined;
		}
		if (typeof monthlyTotalIncome === "number") {
			return monthlyTotalIncome;
		}
		const income = items
			.filter((item) => item.type === "INCOME" && item.status !== "PLANNED")
			.reduce((sum, item) => sum + item.price, 0);
		return income > 0 ? income : undefined;
	}, [items, mode, monthlyTotalIncome]);

	return {
		mode,
		setMode,
		month,
		year,
		periodLabel: formatPeriodLabel(month, year, mode),
		goToPreviousPeriod,
		goToNextPeriod,
		items,
		categories,
		annualMonths: mode === "year" ? annualMetrics?.months ?? [] : [],
		monthlyAverageLabel:
			mode === "year" && annualMetrics && annualMetrics.monthlyAverage > 0
				? formatCurrency(annualMetrics.monthlyAverage)
				: undefined,
		isLoading,
		errorMessage,
		totalSpent,
		totalSpentLabel: formatCurrency(totalSpent),
		totalPlannedExpense,
		totalPlannedExpenseLabel:
			typeof totalPlannedExpense === "number" && totalPlannedExpense > 0
				? formatCurrency(totalPlannedExpense)
				: undefined,
		totalIncome,
		totalIncomeLabel:
			typeof totalIncome === "number" && totalIncome > 0
				? formatCurrency(totalIncome)
				: undefined,
		budgetLimit,
		budgetLimitLabel: budgetLimit ? formatCurrency(budgetLimit) : undefined,
		budgetProgress,
		budgetPercentLabel,
		reload,
		reloadBudget,
		refreshCosts: reload,
		formatCurrency,
		loadSuggestions: () => chatService.listTransactionSuggestions(),
		updateEntry: (input: UpdateTransactionInput) =>
			chatService.updateTransaction(input),
		deleteEntry: (id: string) => chatService.deleteTransaction(id),
	};
}
