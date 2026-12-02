export type FinancialSummary = {
	balance: number;
	salary: number;
	monthlyFixedIncome: number;
	totalMonthlyIncome: number;
	monthlyFixedExpenses: number;
	monthlyEstimatedVariableExpenses: number;
	totalMonthlyExpenses: number;
	monthlySurplus: number;
	variableExpensesCount: number;
};

export type PreviousMonthBalance = {
	referenceMonth: string;
	currentBalance: number;
	salary: number;
	totalIncome: number;
	totalExpense: number;
	totalPlannedIncome: number;
	totalPlannedExpense: number;
	closingBalance: number;
};

export type ProjectionAmountType = "FIXED" | "VARIABLE";

export type ProjectionRecurringItem = {
	id: string;
	title: string;
	amountType: ProjectionAmountType;
	amount?: number;
	dueDay: number;
	tag: string;
};

export type ProjectionGoalRef = {
	id: string;
	title: string;
	targetAmount: number;
	savedAmount: number;
	targetDate: string;
};

export type FinancialProjectionMonth = {
	year: number;
	month: number;
	currentMonth: boolean;
	salary: number;
	totalIncome: number;
	totalExpenses: number;
	netAmount: number;
	projectedBalance: number;
	incomes: ProjectionRecurringItem[];
	expenses: ProjectionRecurringItem[];
	goals: ProjectionGoalRef[];
};

export type GoalStatus = "ACHIEVED" | "ON_TRACK" | "AT_RISK" | "OVERDUE";

export type CustomerGoal = {
	id: string;
	title: string;
	targetAmount: number;
	savedAmount: number;
	remainingAmount: number;
	progressPercentage: number;
	targetDate: string;
	monthsRemaining?: number;
	requiredMonthlySaving?: number;
	monthlySurplus?: number;
	monthlySavingSharePercentage?: number;
	projectedAmount?: number;
	estimatedCompletionMonth?: string;
	status: GoalStatus;
	createdDate?: string;
	updateDate?: string;
};

export type CreateGoalInput = {
	title: string;
	targetAmount: number;
	savedAmount?: number;
	targetDate: string;
};

export type UpdateGoalInput = {
	title?: string;
	targetAmount?: number;
	savedAmount?: number;
	targetDate?: string;
};
