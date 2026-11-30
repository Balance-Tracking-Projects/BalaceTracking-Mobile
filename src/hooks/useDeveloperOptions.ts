import { useCallback, useEffect, useMemo, useState } from "react";

import {
	applyStoredApiBaseUrl,
	clearCustomApiBaseUrl,
	getDefaultApiBaseUrl,
	getStoredApiBaseUrl,
	setCustomApiBaseUrl,
} from "@utils/apiBaseUrl";

export function useDeveloperOptions() {
	const defaultUrl = useMemo(() => getDefaultApiBaseUrl(), []);
	const [mode, setMode] = useState<"default" | "custom">("default");
	const [customUrl, setCustomUrl] = useState("");
	const [effectiveUrl, setEffectiveUrl] = useState(defaultUrl);
	const [isLoading, setIsLoading] = useState(true);
	const [isSaving, setIsSaving] = useState(false);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);
	const [successMessage, setSuccessMessage] = useState<string | null>(null);

	const load = useCallback(async () => {
		setIsLoading(true);
		setErrorMessage(null);
		try {
			const stored = await getStoredApiBaseUrl();
			if (stored) {
				setMode("custom");
				setCustomUrl(stored);
				setEffectiveUrl(stored);
			} else {
				setMode("default");
				setCustomUrl("");
				setEffectiveUrl(defaultUrl);
			}
		} finally {
			setIsLoading(false);
		}
	}, [defaultUrl]);

	useEffect(() => {
		void load();
	}, [load]);

	const save = useCallback(async () => {
		setIsSaving(true);
		setErrorMessage(null);
		setSuccessMessage(null);
		try {
			if (mode === "default") {
				const next = await clearCustomApiBaseUrl();
				setEffectiveUrl(next);
				setCustomUrl("");
				setSuccessMessage("URL padrão aplicada.");
			} else {
				const next = await setCustomApiBaseUrl(customUrl);
				setEffectiveUrl(next);
				setCustomUrl(next);
				setSuccessMessage("URL personalizada salva.");
			}
			await applyStoredApiBaseUrl();
		} catch (error) {
			setErrorMessage(
				error instanceof Error ? error.message : "Não foi possível salvar.",
			);
		} finally {
			setIsSaving(false);
		}
	}, [customUrl, mode]);

	return {
		mode,
		setMode,
		customUrl,
		setCustomUrl,
		defaultUrl,
		effectiveUrl,
		isLoading,
		isSaving,
		errorMessage,
		successMessage,
		save,
	};
}
