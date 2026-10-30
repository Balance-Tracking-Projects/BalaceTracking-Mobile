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

	const normalized = hasTimezone
		? trimmed
		: trimmed.includes("T")
			? `${trimmed}Z`
			: trimmed;

	const date = new Date(normalized);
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

	return new Intl.DateTimeFormat("pt-BR", {
		hour: "2-digit",
		minute: "2-digit",
	}).format(date);
}

export function formatApiDate(value?: string | null): string {
	const date = parseApiDateTime(value);
	if (!date) {
		return "—";
	}

	return new Intl.DateTimeFormat("pt-BR", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
	}).format(date);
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
