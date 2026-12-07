import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type {
	AnnualExpenseMetrics,
	AnnualMonthSpend,
	MonthlyCostItem,
	UpdateTransactionInput,
} from "@domain/chat";
import { chatService } from "@services/chat.service";
import { userService } from "@services/user.service";
import { dataSyncStore } from "@store/dataSyncStore";
import {
	formatBrlCurrency,
	SHORT_MONTH_FORMATTER,
} from "@utils/formatters";

const EMPTY_ANNUAL_MONTHS: AnnualMonthSpend[] = [];

export type CostPeriodMode = "month" | "year";

export type CostCategorySummary = {
	name: string;
	total: number;
	items: MonthlyCostItem[];
};

function formatCurrency(value: number): string {
	return formatBrlCurrency(value);
}

function formatPeriodLabel(month: number, year: number, mode: CostPeriodMode): string {
	if (mode === "year") {
		return String(year);
	}

	const date = new Date(year, month - 1, 1);
	const monthLabel = SHORT_MONTH_FORMATTER.format(date).replace(".", "");
	const capitalized =
		monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1);

	return `${capitalized} ${year}`;
}

function buildCategorySummaries(items: MonthlyCostItem[]): CostCategorySummary[] {
	const byCategory = new Map<string, MonthlyCostItem[]>();

	for (const item of items) {
		if (item.type === "INCOME" || item.status !== "COMPLETED") {
			continue;
		}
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
	const lastLoadedAtRef = useRef(0);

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
	const [rankCategories, setRankCategories] = useState<CostCategorySummary[]>(
		[],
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
			setRankCategories([]);
			setAnnualMetrics(null);
			setPeriodBudget(undefined);
		}
		setErrorMessage(null);

		try {
			let result: Awaited<ReturnType<typeof chatService.listCostsByMonth>>;
			let nextRank: CostCategorySummary[] = [];
			let nextBudget: number | undefined;

			if (targetMode === "month") {
				const [monthlyResult, rankResult, budgetResult] = await Promise.allSettled([
					chatService.listCostsByMonth(targetMonth, targetYear),
					chatService.listMonthlyRank(targetMonth, targetYear),
					userService.getBudget(targetMonth, targetYear),
				]);

				if (monthlyResult.status === "rejected") {
					throw monthlyResult.reason;
				}

				result = monthlyResult.value;
				nextRank = rankResult.status === "fulfilled" ? rankResult.value : [];

				if (
					budgetResult.status === "fulfilled" &&
					budgetResult.value &&
					budgetResult.value.budget > 0
				) {
					nextBudget = budgetResult.value.budget;
				}
			} else {
				result = await chatService.listCostsByYear(targetYear);
				nextRank = result.categories ?? result.annual?.categories ?? [];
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
			setRankCategories(nextRank);
			setPeriodBudget(nextBudget);
			lastLoadedAtRef.current = Date.now();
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
		async (options?: { background?: boolean; minStaleMs?: number }) => {
			if (
				options?.minStaleMs &&
				lastLoadedAtRef.current > 0 &&
				Date.now() - lastLoadedAtRef.current < options.minStaleMs &&
				dataSyncStore.getState().costsInvalidatedAt <= lastLoadedAtRef.current
			) {
				return;
			}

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
		lastLoadedAtRef.current = 0;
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

		if (spent > 0 || rankCategories.length === 0) {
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
		() =>
			mode === "year"
				? annualMetrics?.categories ?? rankCategories
				: buildCategorySummaries(items),
		[annualMetrics, items, mode, rankCategories],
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
		rankCategories,
		annualMonths:
			mode === "year" ? annualMetrics?.months ?? EMPTY_ANNUAL_MONTHS : EMPTY_ANNUAL_MONTHS,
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
