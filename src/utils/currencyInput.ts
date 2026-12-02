import { formatBrlCurrency } from "@utils/formatters";

/** Converte texto digitado (só dígitos, em centavos) para exibição BRL. */
export function formatCurrencyFromDigits(digits: string): string {
	const cents = Number.parseInt(digits || "0", 10);

	if (!Number.isFinite(cents) || cents < 0) {
		return "";
	}

	return formatBrlCurrency(cents / 100);
}

/** Mantém apenas dígitos (centavos) a partir do valor digitado. */
export function extractCurrencyDigits(value: string): string {
	return value.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
}

/** Converte dígitos em reais (number) para a API. */
export function currencyDigitsToNumber(digits: string): number {
	const cents = Number.parseInt(digits || "0", 10);

	if (!Number.isFinite(cents) || cents <= 0) {
		return 0;
	}

	return cents / 100;
}
