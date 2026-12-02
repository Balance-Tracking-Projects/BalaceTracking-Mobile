import AsyncStorage from "@react-native-async-storage/async-storage";

const MONTH_CLOSING_ACK_KEY = "@month_closing_acknowledged_month";

function buildStorageKey(userId?: string): string {
	const trimmed = userId?.trim();
	return trimmed
		? `${MONTH_CLOSING_ACK_KEY}:${trimmed}`
		: MONTH_CLOSING_ACK_KEY;
}

export function isFirstDayOfMonth(date = new Date()): boolean {
	return date.getDate() === 1;
}

export function getCurrentYearMonth(date = new Date()): string {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, "0");
	return `${year}-${month}`;
}

export async function isMonthClosingAcknowledged(
	yearMonth = getCurrentYearMonth(),
	userId?: string,
): Promise<boolean> {
	try {
		const stored = await AsyncStorage.getItem(buildStorageKey(userId));
		return stored === yearMonth;
	} catch {
		return false;
	}
}

export async function acknowledgeMonthClosing(
	yearMonth = getCurrentYearMonth(),
	userId?: string,
): Promise<void> {
	try {
		await AsyncStorage.setItem(buildStorageKey(userId), yearMonth);
	} catch {
		// Ignora falha de persistência local.
	}
}
