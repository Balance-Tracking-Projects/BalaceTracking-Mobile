import type { RecurringTransaction } from "@domain/recurring";
import { toYearMonth } from "@utils/parseApiDateTime";

const MONTH_NAMES = [
	"JANUARY",
	"FEBRUARY",
	"MARCH",
	"APRIL",
	"MAY",
	"JUNE",
	"JULY",
	"AUGUST",
	"SEPTEMBER",
	"OCTOBER",
	"NOVEMBER",
	"DECEMBER",
] as const;

function parseYearMonth(value: string): { year: number; month: number } | null {
	const match = /^(\d{4})-(\d{2})/.exec(value.trim());
	if (!match) {
		return null;
	}

	const year = Number(match[1]);
	const month = Number(match[2]);
	if (!Number.isFinite(year) || month < 1 || month > 12) {
		return null;
	}

	return { year, month };
}

function compareYearMonth(left: string, right: string): number {
	const a = parseYearMonth(left);
	const b = parseYearMonth(right);
	if (!a || !b) {
		return 0;
	}
	return a.year * 12 + a.month - (b.year * 12 + b.month);
}

/** Lista de meses (JANUARY…) inclusivos entre start e end (YYYY-MM). */
export function buildRepeatMonthsBetween(
	startDate: string,
	endDate: string,
): string[] {
	const start = parseYearMonth(startDate);
	const end = parseYearMonth(endDate);
	if (!start || !end) {
		return [];
	}

	const months: string[] = [];
	let year = start.year;
	let month = start.month;

	while (year < end.year || (year === end.year && month <= end.month)) {
		months.push(MONTH_NAMES[month - 1]);
		month += 1;
		if (month > 12) {
			month = 1;
			year += 1;
		}
		if (months.length > 120) {
			break;
		}
	}

	return [...new Set(months)];
}

export function monthNameFromYearMonth(yearMonth: string): string | null {
	const parsed = parseYearMonth(yearMonth);
	if (!parsed) {
		return null;
	}
	return MONTH_NAMES[parsed.month - 1];
}

/** Conta ainda vigente no mês (start ≤ mês ≤ end|∞). */
export function isRecurringActiveInMonth(
	item: Pick<RecurringTransaction, "startDate" | "endDate">,
	yearMonth: string,
): boolean {
	if (compareYearMonth(item.startDate, yearMonth) > 0) {
		return false;
	}
	if (item.endDate && compareYearMonth(item.endDate, yearMonth) < 0) {
		return false;
	}
	return true;
}

/** Conta cobra neste mês (EVERY_MONTH ou mês em repeatMonths). */
export function isRecurringScheduledInMonth(
	item: Pick<
		RecurringTransaction,
		"startDate" | "endDate" | "recurrenceType" | "repeatMonths"
	>,
	yearMonth: string,
): boolean {
	if (!isRecurringActiveInMonth(item, yearMonth)) {
		return false;
	}

	if (item.recurrenceType === "EVERY_MONTH") {
		return true;
	}

	const monthName = monthNameFromYearMonth(yearMonth);
	if (!monthName) {
		return false;
	}

	const selected = item.repeatMonths?.map((value) => value.toUpperCase()) ?? [];
	if (selected.length === 0) {
		// SELECTED_MONTHS sem lista: só o mês de início (comportamento one-shot).
		return compareYearMonth(item.startDate, yearMonth) === 0;
	}

	return selected.includes(monthName);
}

export function effectiveDueDay(dueDay: number, year: number, month: number): number {
	const lastDay = new Date(year, month, 0).getDate();
	return Math.min(Math.max(1, dueDay), lastDay);
}

export function isRecurringDueOnDate(
	item: RecurringTransaction,
	date: Date,
	paidThisMonth: boolean,
): boolean {
	if (paidThisMonth) {
		return false;
	}

	const yearMonth = toYearMonth(date);
	if (!isRecurringScheduledInMonth(item, yearMonth)) {
		return false;
	}

	const year = date.getFullYear();
	const month = date.getMonth() + 1;
	return date.getDate() === effectiveDueDay(item.dueDay, year, month);
}
