import { useCallback, useEffect, useMemo, useState } from "react";

import type {
	CreateRecurringInput,
	RecurringTransaction,
	UpdateRecurringInput,
} from "@domain/recurring";
import { chatService } from "@services/chat.service";
import { recurringService } from "@services/recurring.service";
import { toYearMonth } from "@utils/parseApiDateTime";

export type ContaListItem = RecurringTransaction & {
	paidThisMonth: boolean;
	isDueToday: boolean;
};

function formatCurrency(value?: number): string {
	if (value === undefined) {
		return "variável";
	}

	return new Intl.NumberFormat("pt-BR", {
		style: "currency",
		currency: "BRL",
	}).format(value);
}

function mapContas(
	recurring: RecurringTransaction[],
	paidIds: Set<string>,
	todayDay: number,
): ContaListItem[] {
	return recurring.map((item) => ({
		...item,
		paidThisMonth: paidIds.has(item.id),
		isDueToday: item.dueDay === todayDay && !paidIds.has(item.id),
	}));
}

export function useContas() {
	const [items, setItems] = useState<ContaListItem[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [isMutating, setIsMutating] = useState(false);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);

	const load = useCallback(async () => {
		setIsLoading(true);
		setErrorMessage(null);

		const now = new Date();
		const todayDay = now.getDate();

		try {
			const [recurring, monthly] = await Promise.all([
				recurringService.listRecurring(),
				chatService.listCostsByMonth(now.getMonth() + 1, now.getFullYear()),
			]);

			const paidIds = new Set(
				monthly.items
					.map((item) => item.recurringTransactionId)
					.filter((id): id is string => Boolean(id)),
			);

			setItems(mapContas(recurring, paidIds, todayDay));
		} catch (error) {
			setErrorMessage(
				error instanceof Error
					? error.message
					: "Não foi possível carregar as contas.",
			);
			setItems([]);
		} finally {
			setIsLoading(false);
		}
	}, []);

	useEffect(() => {
		void load();
	}, [load]);

	const dueToday = useMemo(
		() => items.filter((item) => item.isDueToday),
		[items],
	);

	const fixedItems = useMemo(
		() => items.filter((item) => item.amountType === "FIXED"),
		[items],
	);

	const variableItems = useMemo(
		() => items.filter((item) => item.amountType === "VARIABLE"),
		[items],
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
				await load();

				const now = new Date();
				const monthly = await chatService.listCostsByMonth(
					now.getMonth() + 1,
					now.getFullYear(),
				);
				const match = [...monthly.items]
					.filter((item) => item.recurringTransactionId === id)
					.sort((left, right) => {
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
			await load();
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
				await load();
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
				await load();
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
				await load();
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
		dueToday,
		fixedItems,
		variableItems,
		isLoading,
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
