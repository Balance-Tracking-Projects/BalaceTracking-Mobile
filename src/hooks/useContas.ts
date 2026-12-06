import { useCallback, useEffect, useMemo, useState } from "react";

import type { FinancialSummary } from "@domain/finances";
import type {
	CreateRecurringInput,
	RecurringTransaction,
	UpdateRecurringInput,
} from "@domain/recurring";
import { chatService } from "@services/chat.service";
import { recurringService } from "@services/recurring.service";
import { userService } from "@services/user.service";
import {
	extractPaidRecurringIds,
	syncContasDueNotifications,
} from "@utils/contasDueOsNotification";
import { formatBrlCurrency } from "@utils/formatters";
import { toYearMonth } from "@utils/parseApiDateTime";
import {
	isRecurringDueOnDate,
	isRecurringScheduledInMonth,
} from "@utils/recurringSchedule";

export type ContaListItem = RecurringTransaction & {
	paidThisMonth: boolean;
	isDueToday: boolean;
	isActiveThisMonth: boolean;
};

function formatCurrency(value?: number): string {
	if (value === undefined) {
		return "variável";
	}

	return formatBrlCurrency(value);
}

function mapContas(
	recurring: RecurringTransaction[],
	paidIds: Set<string>,
	today: Date,
): ContaListItem[] {
	const yearMonth = toYearMonth(today);
	const todayDay = today.getDate();

	return recurring.map((item) => {
		const paidThisMonth =
			item.status === "COMPLETED" || paidIds.has(item.id);
		const isActiveThisMonth = isRecurringScheduledInMonth(item, yearMonth);
		const isDueToday =
			item.dueDay === todayDay &&
			item.status !== "COMPLETED" &&
			isActiveThisMonth;

		return {
			...item,
			paidThisMonth,
			isActiveThisMonth,
			isDueToday:
				isDueToday ||
				(item.status !== "COMPLETED" &&
					isRecurringDueOnDate(item, today, paidThisMonth)),
		};
	});
}

export function useContas() {
	const [items, setItems] = useState<ContaListItem[]>([]);
	const [summary, setSummary] = useState<FinancialSummary | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [isRefreshing, setIsRefreshing] = useState(false);
	const [isMutating, setIsMutating] = useState(false);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);

	const load = useCallback(async (options?: { background?: boolean }) => {
		const background = options?.background === true;
		if (background) {
			setIsRefreshing(true);
		} else {
			setIsLoading(true);
		}
		setErrorMessage(null);

		const now = new Date();

		try {
			const [recurring, monthly, nextSummary] = await Promise.all([
				recurringService.listRecurring(),
				chatService.listCostsByMonth(now.getMonth() + 1, now.getFullYear()),
				userService.getFinancialSummary().catch(() => null),
			]);

			const paidIds = extractPaidRecurringIds(monthly.items);

			setItems(mapContas(recurring, paidIds, now));
			void syncContasDueNotifications(recurring, paidIds);
			if (nextSummary) {
				setSummary(nextSummary);
			}
		} catch (error) {
			setErrorMessage(
				error instanceof Error
					? error.message
					: "Não foi possível carregar as contas.",
			);
			setItems([]);
		} finally {
			setIsLoading(false);
			setIsRefreshing(false);
		}
	}, []);

	useEffect(() => {
		void load();
	}, [load]);

	const dueToday = useMemo(() => {
		const todayDay = new Date().getDate();
		return items.filter(
			(item) =>
				item.transactionType !== "INCOME" &&
				item.dueDay === todayDay &&
				item.status !== "COMPLETED" &&
				item.isActiveThisMonth,
		);
	}, [items]);

	const expenseItems = useMemo(
		() => items.filter((item) => item.transactionType !== "INCOME"),
		[items],
	);

	const incomeItems = useMemo(
		() => items.filter((item) => item.transactionType === "INCOME"),
		[items],
	);

	/** "Todas as contas" lista saídas (inclui SELECTED_MONTHS fora do mês atual). */
	const fixedItems = useMemo(
		() => expenseItems.filter((item) => item.amountType === "FIXED"),
		[expenseItems],
	);

	const variableItems = useMemo(
		() => expenseItems.filter((item) => item.amountType === "VARIABLE"),
		[expenseItems],
	);

	const incomeFixedItems = useMemo(
		() => incomeItems.filter((item) => item.amountType === "FIXED"),
		[incomeItems],
	);

	const incomeVariableItems = useMemo(
		() => incomeItems.filter((item) => item.amountType === "VARIABLE"),
		[incomeItems],
	);

	const getById = useCallback(
		(id: string) => items.find((item) => item.id === id) ?? null,
		[items],
	);

	const completeOne = useCallback(
		async (
			id: string,
			amount?: number,
		): Promise<{ entryId?: string; recurringId: string }> => {
			setIsMutating(true);
			setErrorMessage(null);

			try {
				await recurringService.completeRecurring({
					id,
					month: toYearMonth(),
					amount,
				});
				await load({ background: true });

				const now = new Date();
				const monthly = await chatService.listCostsByMonth(
					now.getMonth() + 1,
					now.getFullYear(),
				);
				const matchingItems = monthly.items.filter(
					(item) => item.recurringTransactionId === id,
				);
				const completedItems = matchingItems.filter(
					(item) => item.status !== "PLANNED",
				);
				const match = [
					...(completedItems.length > 0 ? completedItems : matchingItems),
				].sort((left, right) => {
					const leftTime =
						Date.parse(left.spentDate ?? left.createdDate ?? "") || 0;
					const rightTime =
						Date.parse(right.spentDate ?? right.createdDate ?? "") || 0;
					return rightTime - leftTime;
				})[0];

				return { entryId: match?.id, recurringId: id };
			} catch (error) {
				setErrorMessage(
					error instanceof Error
						? error.message
						: "Não foi possível registrar o pagamento.",
				);
				throw error;
			} finally {
				setIsMutating(false);
			}
		},
		[load],
	);

	const payAllFixedDueToday = useCallback(async () => {
		const targets = dueToday.filter(
			(item) => item.amountType === "FIXED" && item.amount !== undefined,
		);

		if (targets.length === 0) {
			return;
		}

		setIsMutating(true);
		setErrorMessage(null);

		try {
			for (const item of targets) {
				await recurringService.completeRecurring({
					id: item.id,
					month: toYearMonth(),
					amount: item.amount,
				});
			}
			await load({ background: true });
		} catch (error) {
			setErrorMessage(
				error instanceof Error
					? error.message
					: "Não foi possível pagar as contas fixas.",
			);
			throw error;
		} finally {
			setIsMutating(false);
		}
	}, [dueToday, load]);

	const createConta = useCallback(
		async (input: CreateRecurringInput) => {
			setIsMutating(true);
			setErrorMessage(null);

			try {
				await recurringService.createRecurring(input);
				await load({ background: true });
			} catch (error) {
				setErrorMessage(
					error instanceof Error
						? error.message
						: "Não foi possível criar a conta.",
				);
				throw error;
			} finally {
				setIsMutating(false);
			}
		},
		[load],
	);

	const updateConta = useCallback(
		async (input: UpdateRecurringInput) => {
			setIsMutating(true);
			setErrorMessage(null);

			try {
				await recurringService.updateRecurring(input);
				await load({ background: true });
			} catch (error) {
				setErrorMessage(
					error instanceof Error
						? error.message
						: "Não foi possível atualizar a conta.",
				);
				throw error;
			} finally {
				setIsMutating(false);
			}
		},
		[load],
	);

	const removeConta = useCallback(
		async (id: string) => {
			setIsMutating(true);
			setErrorMessage(null);

			try {
				await recurringService.deleteRecurring(id);
				await load({ background: true });
			} catch (error) {
				setErrorMessage(
					error instanceof Error
						? error.message
						: "Não foi possível remover a conta.",
				);
				throw error;
			} finally {
				setIsMutating(false);
			}
		},
		[load],
	);

	return {
		items,
		summary,
		dueToday,
		fixedItems,
		variableItems,
		incomeFixedItems,
		incomeVariableItems,
		isLoading,
		isRefreshing,
		isMutating,
		errorMessage,
		reload: load,
		getById,
		completeOne,
		payAllFixedDueToday,
		createConta,
		updateConta,
		removeConta,
		formatCurrency,
	};
}
