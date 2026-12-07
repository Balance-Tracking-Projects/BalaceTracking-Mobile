import {
	CLOCK_TIME_FORMATTER,
	NUMERIC_DATE_FORMATTER,
} from "@utils/formatters";

export function parseApiDateTime(value?: string | null): Date | null {
	if (!value || typeof value !== "string") {
		return null;
	}

	const trimmed = value.trim();
	if (!trimmed) {
		return null;
	}

	const hasTimezone =
		/[zZ]$/.test(trimmed) || /[+-]\d{2}:\d{2}$/.test(trimmed) || /[+-]\d{4}$/.test(trimmed);

	if (!hasTimezone && trimmed.includes("T")) {
		const localMatch =
			/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?(?:\.(\d{1,3}))?$/.exec(
				trimmed,
			);
		if (localMatch) {
			const year = Number(localMatch[1]);
			const month = Number(localMatch[2]) - 1;
			const day = Number(localMatch[3]);
			const hour = Number(localMatch[4]);
			const minute = Number(localMatch[5]);
			const second = localMatch[6] ? Number(localMatch[6]) : 0;
			const ms = localMatch[7]
				? Number(localMatch[7].padEnd(3, "0").slice(0, 3))
				: 0;
			const localDate = new Date(year, month, day, hour, minute, second, ms);
			if (!Number.isNaN(localDate.getTime())) {
				return localDate;
			}
		}
	}

	const date = new Date(trimmed);
	if (Number.isNaN(date.getTime())) {
		return null;
	}

	return date;
}

export function formatApiClockTime(value?: string | null): string | undefined {
	const date = parseApiDateTime(value);
	if (!date) {
		return undefined;
	}

	return CLOCK_TIME_FORMATTER.format(date);
}

export function formatApiDate(value?: string | null): string {
	const date = parseApiDateTime(value);
	if (!date) {
		return "—";
	}

	return NUMERIC_DATE_FORMATTER.format(date);
}

export function formatApiDateTime(value?: string | null): string | undefined {
	const date = parseApiDateTime(value);
	if (!date) {
		return undefined;
	}

	return `${NUMERIC_DATE_FORMATTER.format(date)} às ${CLOCK_TIME_FORMATTER.format(date)}`;
}

/** Serializa Date local no formato aceito pelo PATCH (LocalDateTime sem Z). */
export function toApiLocalDateTime(date: Date): string {
	const pad = (n: number) => String(n).padStart(2, "0");
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.000`;
}

export function toYearMonth(date = new Date()): string {
	const pad = (n: number) => String(n).padStart(2, "0");
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}
