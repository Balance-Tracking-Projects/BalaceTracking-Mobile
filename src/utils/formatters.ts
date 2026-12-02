export const BRL_CURRENCY_FORMATTER = new Intl.NumberFormat("pt-BR", {
	style: "currency",
	currency: "BRL",
});

export const SHORT_MONTH_FORMATTER = new Intl.DateTimeFormat("pt-BR", {
	month: "short",
});

export const DAY_MONTH_FORMATTER = new Intl.DateTimeFormat("pt-BR", {
	day: "numeric",
	month: "long",
});

export const CLOCK_TIME_FORMATTER = new Intl.DateTimeFormat("pt-BR", {
	hour: "2-digit",
	minute: "2-digit",
});

export const NUMERIC_DATE_FORMATTER = new Intl.DateTimeFormat("pt-BR", {
	day: "2-digit",
	month: "2-digit",
	year: "numeric",
});

export function formatBrlCurrency(value: number): string {
	return BRL_CURRENCY_FORMATTER.format(value);
}
