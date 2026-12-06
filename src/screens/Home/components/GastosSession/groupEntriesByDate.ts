import type { MonthlyCostItem } from "@domain/chat";
import { DAY_MONTH_FORMATTER } from "@utils/formatters";
import { parseApiDateTime } from "@utils/parseApiDateTime";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type DateEntryGroup = {
	key: string;
	label: string;
	calendarDayUtcMs: number | null;
	entries: MonthlyCostItem[];
	daysSincePrevious: number | null;
};

export function formatDayDiffLabel(days: number): string {
	return days === 1 ? "1 dia" : `${days} dias`;
}

export function formatDateSectionLabel(
	date: Date,
	referenceYear: number,
): string {
	const base = DAY_MONTH_FORMATTER.format(date);
	if (date.getFullYear() !== referenceYear) {
		return `${base} de ${date.getFullYear()}`;
	}
	return base;
}

export function groupEntriesByDate(
	entries: MonthlyCostItem[],
	referenceYear: number,
): DateEntryGroup[] {
	const groupsMap = new Map<string, DateEntryGroup>();
	const noDateEntries: MonthlyCostItem[] = [];

	for (const entry of entries) {
		const raw = entry.spentDate ?? entry.createdDate;
		const parsed = parseApiDateTime(raw);

		if (!parsed) {
			noDateEntries.push(entry);
			continue;
		}

		const y = parsed.getFullYear();
		const m = parsed.getMonth() + 1;
		const d = parsed.getDate();
		const key = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

		const existing = groupsMap.get(key);
		if (existing) {
			existing.entries.push(entry);
			continue;
		}

		groupsMap.set(key, {
			key,
			label: formatDateSectionLabel(parsed, referenceYear),
			calendarDayUtcMs: Date.UTC(y, m - 1, d),
			entries: [entry],
			daysSincePrevious: null,
		});
	}

	const groups = [...groupsMap.values()];

	if (noDateEntries.length > 0) {
		groups.push({
			key: "no-date",
			label: "Sem data",
			calendarDayUtcMs: null,
			entries: noDateEntries,
			daysSincePrevious: null,
		});
	}

	for (let index = 1; index < groups.length; index += 1) {
		const prevMs = groups[index - 1].calendarDayUtcMs;
		const currMs = groups[index].calendarDayUtcMs;

		if (prevMs !== null && currMs !== null) {
			const diff = Math.round(Math.abs(prevMs - currMs) / MS_PER_DAY);
			groups[index].daysSincePrevious = diff > 0 ? diff : null;
		} else {
			groups[index].daysSincePrevious = null;
		}
	}

	return groups;
}
