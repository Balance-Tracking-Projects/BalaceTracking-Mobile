import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import { Alert } from "react-native";

import {
	ApiError,
	type CustomerDeviceRequestResponse,
} from "@domain/auth";
import { userService } from "@services/user.service";
import { loginStore } from "@store/loginStore";
import { sessionStore } from "@store/sessionStore";
import { biometricStorage } from "@utils/biometricStorage";
import { getDeviceId } from "@utils/deviceId";

type ProcessingAction = "accept" | "reject" | null;

type LoadDevicesOptions = {
	isRefresh?: boolean;
	preserveMessages?: boolean;
};

export function useDevices() {
	const [isLoading, setIsLoading] = useState(true);
	const [isRefreshing, setIsRefreshing] = useState(false);
	const [processingAction, setProcessingAction] =
		useState<ProcessingAction>(null);
	const [localDeviceId, setLocalDeviceId] = useState("");
	const [authorizedDeviceId, setAuthorizedDeviceId] = useState<string | null>(
		null,
	);
	const [pendingRequest, setPendingRequest] =
		useState<CustomerDeviceRequestResponse | null>(null);
	const [errorMessage, setErrorMessage] = useState("");
	const [feedbackMessage, setFeedbackMessage] = useState("");

	const loadDevices = useCallback(
		async ({ isRefresh = false, preserveMessages = false }: LoadDevicesOptions = {}) => {
			if (isRefresh) {
				setIsRefreshing(true);
			} else if (!preserveMessages) {
				setIsLoading(true);
			}

			if (!preserveMessages) {
				setErrorMessage("");
				setFeedbackMessage("");
			}

			try {
				const [currentDeviceId, response] = await Promise.all([
					getDeviceId(),
					userService.getCustomerDevice(),
				]);

				setLocalDeviceId(currentDeviceId);
				setAuthorizedDeviceId(response.authorizedDeviceId);
				setPendingRequest(response.pendingRequest);
			} catch (error) {
				setErrorMessage(
					error instanceof Error
						? error.message
						: "Não foi possível consultar os dispositivos.",
				);
			} finally {
				setIsLoading(false);
				setIsRefreshing(false);
			}
		},
		[],
	);

	useFocusEffect(
		useCallback(() => {
			void loadDevices();
		}, [loadDevices]),
	);

	const refresh = useCallback(() => {
		void loadDevices({ isRefresh: true });
	}, [loadDevices]);

	const processRequest = useCallback(
		async (accepted: boolean) => {
			if (!pendingRequest || processingAction !== null) {
				return;
			}

			setProcessingAction(accepted ? "accept" : "reject");
			setErrorMessage("");
			setFeedbackMessage("");

			try {
				const result = await userService.processDeviceSwap({
					id: pendingRequest.id,
					accepted,
				});

				if (accepted) {
					try {
						await biometricStorage.clear();
					} catch {
						// Ignora falhas de limpeza no SecureStore para não impedir o logout imediato.
					}
					loginStore.getState().resetLogin();
					sessionStore.getState().signOut();
					Alert.alert(
						"Dispositivo atualizado",
						result.message ||
							"O novo dispositivo foi autorizado e sua sessão neste aparelho foi encerrada.",
					);
					return;
				}

				setPendingRequest(null);
				setFeedbackMessage(
					result.message ||
						"Solicitação de troca de dispositivo recusada com sucesso.",
				);
				void loadDevices({ preserveMessages: true });
			} catch (error) {
				if (error instanceof ApiError && error.status === 404) {
					setPendingRequest(null);
					setErrorMessage(
						"Solicitação de troca de dispositivo não encontrada ou expirada.",
					);
					void loadDevices({ preserveMessages: true });
					return;
				}

				setErrorMessage(
					error instanceof Error
						? error.message
						: "Não foi possível processar a solicitação.",
				);
			} finally {
				setProcessingAction(null);
			}
		},
		[loadDevices, pendingRequest, processingAction],
	);

	const acceptRequest = useCallback(async () => {
		await processRequest(true);
	}, [processRequest]);

	const rejectRequest = useCallback(async () => {
		await processRequest(false);
	}, [processRequest]);

	const isCurrentDeviceAuthorized =
		Boolean(localDeviceId) &&
		Boolean(authorizedDeviceId) &&
		localDeviceId === authorizedDeviceId;

	return {
		isLoading,
		isRefreshing,
		processingAction,
		isProcessing: processingAction !== null,
		localDeviceId,
		authorizedDeviceId,
		isCurrentDeviceAuthorized,
		pendingRequest,
		errorMessage,
		feedbackMessage,
		refresh,
		acceptRequest,
		rejectRequest,
	};
}
