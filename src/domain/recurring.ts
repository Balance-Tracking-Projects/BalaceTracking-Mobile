export type AmountType = "FIXED" | "VARIABLE";
export type TransactionType = "INCOME" | "EXPENSE";
export type RecurrenceType = "EVERY_MONTH" | "SELECTED_MONTHS";
export type RecurringStatus = "COMPLETED" | "PENDING" | "OVERDUE";

export type RecurringTransaction = {
	id: string;
	title: string;
	amountType: AmountType;
	amount?: number;
	transactionType: TransactionType;
	dueDay: number;
	recurrenceType: RecurrenceType;
	repeatMonths?: string[];
	tag: string;
	startDate: string;
	endDate?: string;
	status?: RecurringStatus;
};

export type CreateRecurringInput = {
	title: string;
	amountType: AmountType;
	amount?: number | null;
	transactionType: TransactionType;
	dueDay: number;
	recurrenceType: RecurrenceType;
	repeatMonths?: string[];
	tag: string;
	startDate: string;
	endDate?: string;
};

export type UpdateRecurringInput = {
	id: string;
	title: string;
	amountType: AmountType;
	amount?: number | null;
	transactionType: TransactionType;
	dueDay: number;
	recurrenceType: RecurrenceType;
	repeatMonths?: string[];
	tag: string;
	startDate: string;
	endDate?: string | null;
};

export type CompleteRecurringInput = {
	id: string;
	month: string;
	amount?: number;
};
