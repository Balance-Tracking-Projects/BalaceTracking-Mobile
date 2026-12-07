import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { navigationRef } from "@routes/navigationRef";
import { captureAndRecordError } from "@sdks/sdkHub";
import { firebaseErrorMessageStore } from "@store/firebaseErrorMessageStore";
import { sessionStore } from "@store/sessionStore";
import {
	TAB_PAGE_ORDER,
	tabPageStore,
	type TabPageId,
} from "@store/tabPageStore";
import {
	getCurrentYearMonth,
	isMonthClosingAcknowledged,
} from "@utils/monthClosingNotification";

const LEGACY_MONTH_START_CHANNEL_ID = "month-start-reminder";
export const MONTH_START_CHANNEL_ID = "month-start-reminder-v2";
export const MONTH_START_NOTIFICATION_PREFIX = "month-start-balance-";
export const MONTH_START_NOTIFICATION_TYPE = "month_start_balance";
const LAST_HANDLED_NOTIFICATION_KEY = "@last_handled_notification_response";
const MONTH_START_HOUR = 9;
const MONTH_START_MINUTE = 0;
const MONTHS_AHEAD_TO_SCHEDULE = 12;

const PT_BR_MONTH_NAMES = [
	"Janeiro",
	"Fevereiro",
	"Março",
	"Abril",
	"Maio",
	"Junho",
	"Julho",
	"Agosto",
	"Setembro",
	"Outubro",
	"Novembro",
	"Dezembro",
] as const;

const handledResponseKeys = new Set<string>();
let notificationHandlerConfigured = false;
let inFlightPermissionRequest: Promise<boolean> | null = null;
let inFlightMonthStartSync: Promise<void> | null = null;
let monthStartChannelEnsured = false;

export function buildMonthStartNotificationBody(monthIndex: number): string {
	const safeIndex = ((monthIndex % 12) + 12) % 12;
	const monthName = PT_BR_MONTH_NAMES[safeIndex];
	return `${monthName} chegou! Atualize seu saldo para continuar acompanhando os gastos.`;
}

export function buildMonthStartIdentifier(yearMonth: string): string {
	return `${MONTH_START_NOTIFICATION_PREFIX}${yearMonth}`;
}

export function configureNotificationHandler(): void {
	if (notificationHandlerConfigured) {
		return;
	}

	notificationHandlerConfigured = true;
	Notifications.setNotificationHandler({
		handleNotification: async () => ({
			shouldShowBanner: true,
			shouldShowList: true,
			shouldPlaySound: true,
			shouldSetBadge: false,
		}),
	});
}

export function hasExpectedAndroidChannel(
	item: { trigger?: unknown; content?: { data?: unknown } },
	expectedChannelId: string,
): boolean {
	if (Platform.OS !== "android") {
		return true;
	}

	const trigger = item.trigger;
	const triggerChannelId =
		typeof trigger === "object" &&
		trigger !== null &&
		"channelId" in trigger
			? (trigger as { channelId?: unknown }).channelId
			: undefined;

	const data = item.content?.data;
	const dataChannelId =
		typeof data === "object" && data !== null && "channelId" in data
			? (data as { channelId?: unknown }).channelId
			: undefined;

	return (
		triggerChannelId === expectedChannelId ||
		dataChannelId === expectedChannelId
	);
}

export function recordNotificationError(
	functionName: string,
	error: unknown,
): void {
	if (__DEV__) {
		console.warn(`[notifications] ${functionName}:`, error);
	}

	try {
		firebaseErrorMessageStore.getState().setFirebaseErrorMessage({
			functionName,
			errorMessage: error instanceof Error ? error.message : String(error),
		});
		void captureAndRecordError(functionName);
	} catch {
		// Nunca interrompe o fluxo caso o registro de telemetria falhe.
	}
}

export async function ensureMonthStartNotificationChannel(): Promise<void> {
	if (Platform.OS !== "android" || monthStartChannelEnsured) {
		return;
	}

	try {
		await Notifications.deleteNotificationChannelAsync?.(
			LEGACY_MONTH_START_CHANNEL_ID,
		);
	} catch {
		// Ignora falha ao remover canal legado.
	}

	await Notifications.setNotificationChannelAsync(MONTH_START_CHANNEL_ID, {
		name: "Lembrete mensal",
		importance: Notifications.AndroidImportance.HIGH,
		vibrationPattern: [0, 250, 250, 250],
		lightColor: "#356B7D",
	});
	monthStartChannelEnsured = true;
}

export async function ensureNotificationPermissions(): Promise<boolean> {
	if (inFlightPermissionRequest) {
		return inFlightPermissionRequest;
	}

	inFlightPermissionRequest = (async () => {
		const current = await Notifications.getPermissionsAsync();
		const currentGranted =
			current.granted ||
			current.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;

		if (currentGranted) {
			return true;
		}

		if (current.canAskAgain === false) {
			return false;
		}

		const requested = await Notifications.requestPermissionsAsync();
		return (
			requested.granted ||
			requested.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
		);
	})().finally(() => {
		inFlightPermissionRequest = null;
	});

	return inFlightPermissionRequest;
}

export async function syncMonthStartNotifications(userId?: string): Promise<void> {
	if (inFlightMonthStartSync) {
		return inFlightMonthStartSync;
	}

	inFlightMonthStartSync = (async () => {
		try {
			await ensureMonthStartNotificationChannel();
			const granted = await ensureNotificationPermissions();
			if (!granted) {
				return;
			}

			const now = new Date();
			const currentYear = now.getFullYear();
			const currentMonth = now.getMonth();
			const firstOfCurrentMonth = new Date(
				currentYear,
				currentMonth,
				1,
				MONTH_START_HOUR,
				MONTH_START_MINUTE,
				0,
				0,
			);
			const currentYearMonth = getCurrentYearMonth(now);
			const includeCurrentMonth =
				firstOfCurrentMonth.getTime() > now.getTime() &&
				!(await isMonthClosingAcknowledged(currentYearMonth, userId));
			const startOffset = includeCurrentMonth ? 0 : 1;

			const targets: Array<{
				identifier: string;
				yearMonth: string;
				body: string;
				triggerDate: Date;
			}> = [];

			for (let i = 0; i < MONTHS_AHEAD_TO_SCHEDULE; i += 1) {
				const triggerDate = new Date(
					currentYear,
					currentMonth + startOffset + i,
					1,
					MONTH_START_HOUR,
					MONTH_START_MINUTE,
					0,
					0,
				);
				const yearMonth = getCurrentYearMonth(triggerDate);
				targets.push({
					identifier: buildMonthStartIdentifier(yearMonth),
					yearMonth,
					body: buildMonthStartNotificationBody(triggerDate.getMonth()),
					triggerDate,
				});
			}

			const targetIds = new Set(targets.map((target) => target.identifier));
			const scheduled = await Notifications.getAllScheduledNotificationsAsync();
			const scheduledIds = new Set<string>();

			for (const item of scheduled) {
				if (!item.identifier.startsWith(MONTH_START_NOTIFICATION_PREFIX)) {
					continue;
				}

				if (
					!targetIds.has(item.identifier) ||
					!hasExpectedAndroidChannel(item, MONTH_START_CHANNEL_ID)
				) {
					await Notifications.cancelScheduledNotificationAsync(item.identifier);
					continue;
				}

				scheduledIds.add(item.identifier);
			}

			for (const target of targets) {
				if (scheduledIds.has(target.identifier)) {
					continue;
				}

				await Notifications.scheduleNotificationAsync({
					identifier: target.identifier,
					content: {
						title: "Balancio",
						body: target.body,
						sound: true,
						data: {
							type: MONTH_START_NOTIFICATION_TYPE,
							targetTab: "financas",
							yearMonth: target.yearMonth,
							channelId: MONTH_START_CHANNEL_ID,
						},
					},
					trigger: {
						type: Notifications.SchedulableTriggerInputTypes.DATE,
						date: target.triggerDate,
						...(Platform.OS === "android"
							? { channelId: MONTH_START_CHANNEL_ID }
							: {}),
					},
				});
			}
		} catch (error) {
			recordNotificationError("syncMonthStartNotifications", error);
		} finally {
			inFlightMonthStartSync = null;
		}
	})();

	return inFlightMonthStartSync;
}

export async function cancelAllMonthStartNotifications(): Promise<void> {
	try {
		const scheduled = await Notifications.getAllScheduledNotificationsAsync();
		for (const item of scheduled) {
			if (item.identifier.startsWith(MONTH_START_NOTIFICATION_PREFIX)) {
				await Notifications.cancelScheduledNotificationAsync(item.identifier);
			}
		}
	} catch {
		// Ignora erro ao limpar lembretes mensais no logout.
	}
}

export async function cancelCurrentMonthStartNotification(
	yearMonth = getCurrentYearMonth(),
): Promise<void> {
	try {
		await Notifications.cancelScheduledNotificationAsync(
			buildMonthStartIdentifier(yearMonth),
		);
	} catch {
		// Ignora erro ao cancelar notificação local.
	}
}

function resolveNotificationTargetTab(
	data: Record<string, unknown>,
): TabPageId | null {
	const rawTarget = data.targetTab;
	if (
		typeof rawTarget === "string" &&
		(TAB_PAGE_ORDER as readonly string[]).includes(rawTarget)
	) {
		return rawTarget as TabPageId;
	}

	if (data.type === MONTH_START_NOTIFICATION_TYPE) {
		return "financas";
	}

	return null;
}

export async function handleOsNotificationResponse(
	response: Notifications.NotificationResponse | null | undefined,
): Promise<void> {
	if (!response) {
		return;
	}

	const rawData = response.notification.request.content.data;
	if (typeof rawData !== "object" || rawData === null) {
		return;
	}

	const targetTab = resolveNotificationTargetTab(
		rawData as Record<string, unknown>,
	);
	if (!targetTab) {
		return;
	}

	const responseKey = `${response.notification.request.identifier}:${response.notification.date}`;
	if (handledResponseKeys.has(responseKey)) {
		return;
	}

	try {
		const lastStored = await AsyncStorage.getItem(LAST_HANDLED_NOTIFICATION_KEY);
		if (lastStored === responseKey) {
			handledResponseKeys.add(responseKey);
			return;
		}

		handledResponseKeys.add(responseKey);
		await AsyncStorage.setItem(LAST_HANDLED_NOTIFICATION_KEY, responseKey);
	} catch {
		handledResponseKeys.add(responseKey);
	}

	try {
		Notifications.clearLastNotificationResponse?.();
	} catch {
		// Ignora se não suportado na plataforma.
	}

	if (sessionStore.getState().isAuthenticated) {
		tabPageStore.getState().requestPage(targetTab);

		if (navigationRef.isReady()) {
			const currentRoute = navigationRef.getCurrentRoute()?.name;
			if (
				currentRoute &&
				currentRoute !== "appTabNavigator" &&
				!(targetTab === "financas" && currentRoute === "finances")
			) {
				navigationRef.navigate("appTabNavigator" as never);
			}
		}
		return;
	}

	tabPageStore.getState().setPendingPage(targetTab);
}

export const handleMonthStartNotificationResponse =
	handleOsNotificationResponse;
