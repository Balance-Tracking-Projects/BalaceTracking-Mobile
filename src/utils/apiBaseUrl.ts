import AsyncStorage from "@react-native-async-storage/async-storage";

import { EnvConfig } from "@config/env.config";
import { setApiBaseUrl } from "@services/api";

const API_BASE_URL_KEY = "@api_base_url";

export function getDefaultApiBaseUrl(): string {
	return EnvConfig.BASE_URL.replace(/\/+$/, "");
}

export async function getStoredApiBaseUrl(): Promise<string | null> {
	try {
		const value = await AsyncStorage.getItem(API_BASE_URL_KEY);
		const trimmed = value?.trim();
		return trimmed ? trimmed.replace(/\/+$/, "") : null;
	} catch {
		return null;
	}
}

export async function getResolvedApiBaseUrl(): Promise<string> {
	const stored = await getStoredApiBaseUrl();
	return stored ?? getDefaultApiBaseUrl();
}

export async function setCustomApiBaseUrl(url: string): Promise<string> {
	const normalized = url.trim().replace(/\/+$/, "");
	if (!normalized) {
		throw new Error("Informe uma URL válida.");
	}
	if (!/^https?:\/\//i.test(normalized)) {
		throw new Error("A URL deve começar com http:// ou https://.");
	}
	await AsyncStorage.setItem(API_BASE_URL_KEY, normalized);
	setApiBaseUrl(normalized);
	return normalized;
}

export async function clearCustomApiBaseUrl(): Promise<string> {
	await AsyncStorage.removeItem(API_BASE_URL_KEY);
	const fallback = getDefaultApiBaseUrl();
	setApiBaseUrl(fallback);
	return fallback;
}

export async function applyStoredApiBaseUrl(): Promise<string> {
	const resolved = await getResolvedApiBaseUrl();
	setApiBaseUrl(resolved);
	return resolved;
}
