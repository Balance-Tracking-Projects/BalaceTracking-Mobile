import { useCallback, useEffect, useMemo } from "react";

import type { MonthlyCostItem } from "@domain/chat";
import type {
	CreateRecurringInput,
	RecurringTransaction,
	UpdateRecurringInput,
} from "@domain/recurring";
import { chatService } from "@services/chat.service";
import { recurringService } from "@services/recurring.service";
import { userService } from "@services/user.service";
import { contasStore, type ContaListItem } from "@store/contasStore";
import { dataSyncStore } from "@store/dataSyncStore";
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

export type { ContaListItem };

let inFlightLoad: Promise<MonthlyCostItem[] | null> | null = null;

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

type UseContasOptions = {
	autoLoad?: boolean;
};

export function useContas(options?: UseContasOptions) {
	const autoLoad = options?.autoLoad ?? true;

	const items = contasStore((state) => state.items);
	const summary = contasStore((state) => state.summary);
	const isLoading = contasStore((state) => state.isLoading);
	const isRefreshing = contasStore((state) => state.isRefreshing);
	const isMutating = contasStore((state) => state.isMutating);
	const errorMessage = contasStore((state) => state.errorMessage);

	const load = useCallback(
		async (loadOptions?: {
			background?: boolean;
			minStaleMs?: number;
		}): Promise<MonthlyCostItem[] | null> => {
			const state = contasStore.getState();

			if (
				loadOptions?.minStaleMs &&
				state.lastLoadedAt > 0 &&
				Date.now() - state.lastLoadedAt < loadOptions.minStaleMs &&
				dataSyncStore.getState().contasInvalidatedAt <= state.lastLoadedAt
			) {
				return null;
			}

			if (inFlightLoad) {
				return inFlightLoad;
			}

			const background = loadOptions?.background === true;
			if (background) {
				state.setIsRefreshing(true);
			} else {
				state.setIsLoading(true);
			}
			state.setErrorMessage(null);

			const run = (async () => {
				const now = new Date();

				try {
					const [recurring, monthly, nextSummary] = await Promise.all([
						recurringService.listRecurring(),
						chatService.listCostsByMonth(
							now.getMonth() + 1,
							now.getFullYear(),
						),
						userService.getFinancialSummary().catch(() => null),
					]);

					const paidIds = extractPaidRecurringIds(monthly.items);

					contasStore.getState().setLoadedData({
						items: mapContas(recurring, paidIds, now),
						summary: nextSummary,
						loadedAt: Date.now(),
					});
					void syncContasDueNotifications(recurring, paidIds);

					return monthly.items;
				} catch (error) {
					contasStore
						.getState()
						.setErrorMessage(
							error instanceof Error
								? error.message
								: "Não foi possível carregar as contas.",
						);
					if (!background) {
						contasStore.getState().setItems([]);
					}
					return null;
				} finally {
					contasStore.getState().setIsLoading(false);
					contasStore.getState().setIsRefreshing(false);
					inFlightLoad = null;
				}
			})();

			inFlightLoad = run;
			return run;
		},
		[],
	);

	useEffect(() => {
		if (!autoLoad) {
			return;
		}
		void load({
			background: contasStore.getState().lastLoadedAt > 0,
			minStaleMs: 30_000,
		});
	}, [autoLoad, load]);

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
			contasStore.getState().setIsMutating(true);
			contasStore.getState().setErrorMessage(null);

			try {
				await recurringService.completeRecurring({
					id,
					month: toYearMonth(),
					amount,
				});
				const monthlyItems = await load({ background: true });
				dataSyncStore.getState().invalidateCosts();
				dataSyncStore.getState().invalidateFinances();

				const resolvedItems =
					monthlyItems ??
					(await chatService
						.listCostsByMonth(
							new Date().getMonth() + 1,
							new Date().getFullYear(),
						)
						.then((res) => res.items)) ??
					[];

				const matchingItems = resolvedItems.filter(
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
				contasStore
					.getState()
					.setErrorMessage(
						error instanceof Error
							? error.message
							: "Não foi possível registrar o pagamento.",
					);
				throw error;
			} finally {
				contasStore.getState().setIsMutating(false);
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

		contasStore.getState().setIsMutating(true);
		contasStore.getState().setErrorMessage(null);

		try {
			const yearMonth = toYearMonth();
			await Promise.all(
				targets.map((item) =>
					recurringService.completeRecurring({
						id: item.id,
						month: yearMonth,
						amount: item.amount,
					}),
				),
			);
			await load({ background: true });
			dataSyncStore.getState().invalidateCosts();
			dataSyncStore.getState().invalidateFinances();
		} catch (error) {
			contasStore
				.getState()
				.setErrorMessage(
					error instanceof Error
						? error.message
						: "Não foi possível pagar as contas fixas.",
				);
			throw error;
		} finally {
			contasStore.getState().setIsMutating(false);
		}
	}, [dueToday, load]);

	const createConta = useCallback(
		async (input: CreateRecurringInput) => {
			contasStore.getState().setIsMutating(true);
			contasStore.getState().setErrorMessage(null);

			try {
				await recurringService.createRecurring(input);
				await load({ background: true });
				dataSyncStore.getState().invalidateCosts();
				dataSyncStore.getState().invalidateFinances();
			} catch (error) {
				contasStore
					.getState()
					.setErrorMessage(
						error instanceof Error
							? error.message
							: "Não foi possível criar a conta.",
					);
				throw error;
			} finally {
				contasStore.getState().setIsMutating(false);
			}
		},
		[load],
	);

	const updateConta = useCallback(
		async (input: UpdateRecurringInput) => {
			contasStore.getState().setIsMutating(true);
			contasStore.getState().setErrorMessage(null);

			try {
				await recurringService.updateRecurring(input);
				await load({ background: true });
				dataSyncStore.getState().invalidateCosts();
				dataSyncStore.getState().invalidateFinances();
			} catch (error) {
				contasStore
					.getState()
					.setErrorMessage(
						error instanceof Error
							? error.message
							: "Não foi possível atualizar a conta.",
					);
				throw error;
			} finally {
				contasStore.getState().setIsMutating(false);
			}
		},
		[load],
	);

	const removeConta = useCallback(
		async (id: string) => {
			contasStore.getState().setIsMutating(true);
			contasStore.getState().setErrorMessage(null);

			try {
				await recurringService.deleteRecurring(id);
				await load({ background: true });
				dataSyncStore.getState().invalidateCosts();
				dataSyncStore.getState().invalidateFinances();
			} catch (error) {
				contasStore
					.getState()
					.setErrorMessage(
						error instanceof Error
							? error.message
							: "Não foi possível remover a conta.",
					);
				throw error;
			} finally {
				contasStore.getState().setIsMutating(false);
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
