import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import type { RecurringTransaction } from "@domain/recurring";
import { chatService } from "@services/chat.service";
import { recurringService } from "@services/recurring.service";
import { ensureNotificationPermissions } from "@utils/monthStartOsNotification";
import { toYearMonth } from "@utils/parseApiDateTime";
import {
	effectiveDueDay,
	isRecurringScheduledInMonth,
} from "@utils/recurringSchedule";

export const CONTAS_DUE_CHANNEL_ID = "contas-due-reminder";
export const CONTAS_DUE_NOTIFICATION_PREFIX = "contas-due-";
export const CONTAS_DUE_NOTIFICATION_TYPE = "contas_due_today";
const CONTAS_DUE_HOUR = 8;
const CONTAS_DUE_MINUTE = 0;
const DAYS_AHEAD_TO_SCHEDULE = 60;
export const CONTAS_DUE_NOTIFICATION_BODY =
	"Bom dia! Não esqueça de pagar suas contas pendentes de hoje.";

let inFlightContasSync: Promise<void> | null = null;

function formatDateKey(date: Date): string {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${year}-${month}-${day}`;
}

export function buildContasDueIdentifier(dateKey: string): string {
	return `${CONTAS_DUE_NOTIFICATION_PREFIX}${dateKey}`;
}

export async function ensureContasDueNotificationChannel(): Promise<void> {
	if (Platform.OS !== "android") {
		return;
	}

	await Notifications.setNotificationChannelAsync(CONTAS_DUE_CHANNEL_ID, {
		name: "Lembrete de contas",
		importance: Notifications.AndroidImportance.DEFAULT,
		vibrationPattern: [0, 250, 250, 250],
		lightColor: "#356B7D",
	});
}

export function collectPendingDueDates(
	recurring: RecurringTransaction[],
	paidIds: ReadonlySet<string>,
	now = new Date(),
	daysAhead = DAYS_AHEAD_TO_SCHEDULE,
): Array<{ dateKey: string; triggerDate: Date }> {
	const expenses = recurring.filter(
		(item) => item.transactionType !== "INCOME",
	);
	if (expenses.length === 0) {
		return [];
	}

	const currentYearMonth = toYearMonth(now);
	const targets: Array<{ dateKey: string; triggerDate: Date }> = [];

	for (let dayOffset = 0; dayOffset <= daysAhead; dayOffset += 1) {
		const triggerDate = new Date(
			now.getFullYear(),
			now.getMonth(),
			now.getDate() + dayOffset,
			CONTAS_DUE_HOUR,
			CONTAS_DUE_MINUTE,
			0,
			0,
		);

		if (triggerDate.getTime() <= now.getTime()) {
			continue;
		}

		const year = triggerDate.getFullYear();
		const month = triggerDate.getMonth() + 1;
		const day = triggerDate.getDate();
		const yearMonth = toYearMonth(triggerDate);
		const isCurrentMonth = yearMonth === currentYearMonth;

		const hasPendingForDay = expenses.some((item) => {
			if (
				isCurrentMonth &&
				(item.status === "COMPLETED" || paidIds.has(item.id))
			) {
				return false;
			}

			return (
				isRecurringScheduledInMonth(item, yearMonth) &&
				effectiveDueDay(item.dueDay, year, month) === day
			);
		});

		if (hasPendingForDay) {
			targets.push({
				dateKey: formatDateKey(triggerDate),
				triggerDate,
			});
		}
	}

	return targets;
}

export async function syncContasDueNotifications(
	recurring: RecurringTransaction[],
	paidIds: ReadonlySet<string>,
): Promise<void> {
	try {
		await ensureContasDueNotificationChannel();
		const granted = await ensureNotificationPermissions();
		if (!granted) {
			return;
		}

		const targets = collectPendingDueDates(recurring, paidIds);
		const targetIds = new Set(
			targets.map((target) => buildContasDueIdentifier(target.dateKey)),
		);

		const scheduled = await Notifications.getAllScheduledNotificationsAsync();
		const scheduledIds = new Set<string>();

		for (const item of scheduled) {
			if (!item.identifier.startsWith(CONTAS_DUE_NOTIFICATION_PREFIX)) {
				continue;
			}

			if (!targetIds.has(item.identifier)) {
				await Notifications.cancelScheduledNotificationAsync(item.identifier);
				continue;
			}

			scheduledIds.add(item.identifier);
		}

		for (const target of targets) {
			const identifier = buildContasDueIdentifier(target.dateKey);
			if (scheduledIds.has(identifier)) {
				continue;
			}

			await Notifications.scheduleNotificationAsync({
				identifier,
				content: {
					title: "Balancio",
					body: CONTAS_DUE_NOTIFICATION_BODY,
					sound: true,
					data: {
						type: CONTAS_DUE_NOTIFICATION_TYPE,
						targetTab: "contas",
						dateKey: target.dateKey,
					},
				},
				trigger: {
					type: Notifications.SchedulableTriggerInputTypes.DATE,
					date: target.triggerDate,
					...(Platform.OS === "android"
						? { channelId: CONTAS_DUE_CHANNEL_ID }
						: {}),
				},
			});
		}
	} catch {
		// Falha no agendamento local nunca deve interromper o fluxo de Contas.
	}
}

export async function syncContasDueNotificationsFromApi(): Promise<void> {
	if (inFlightContasSync) {
		return inFlightContasSync;
	}

	inFlightContasSync = (async () => {
		try {
			const now = new Date();
			const [recurring, monthly] = await Promise.all([
				recurringService.listRecurring(),
				chatService.listCostsByMonth(now.getMonth() + 1, now.getFullYear()),
			]);

			const paidIds = new Set(
				monthly.items
					.map((item) => item.recurringTransactionId)
					.filter((id): id is string => Boolean(id)),
			);

			await syncContasDueNotifications(recurring, paidIds);
		} catch {
			// Ignora erros de rede ao sincronizar lembretes em segundo plano.
		} finally {
			inFlightContasSync = null;
		}
	})();

	return inFlightContasSync;
}

export async function cancelAllContasDueNotifications(): Promise<void> {
	try {
		const scheduled = await Notifications.getAllScheduledNotificationsAsync();
		for (const item of scheduled) {
			if (item.identifier.startsWith(CONTAS_DUE_NOTIFICATION_PREFIX)) {
				await Notifications.cancelScheduledNotificationAsync(item.identifier);
			}
		}
	} catch {
		// Ignora erro ao limpar lembretes locais no logout.
	}
}
