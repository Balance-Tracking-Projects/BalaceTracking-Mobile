import { useNavigation, useRoute } from "@react-navigation/native";
import { useCallback, useState } from "react";
import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Box } from "@components/Box";
import { Button } from "@components/Button";
import { Header } from "@components/Header";
import { Icon } from "@components/Icon";
import { ScreenBackground } from "@components/ScreenBackground";
import { Text } from "@components/Text";
import { ApiError } from "@domain/auth";
import type { AuthRouteProp, TAuthStackNavigationProp } from "@routes/types";
import { userService } from "@services/user.service";
import { theme } from "@theme/theme";
import { getDeviceId } from "@utils/deviceId";

type UnauthorizedDeviceStatus =
	| "unauthorized"
	| "requesting"
	| "requested"
	| "alreadyAuthorized";

const BADGE_SIZE = theme.spacing.s56;
const BADGE_ICON_SIZE = 28;
const ICON_STROKE_WIDTH = 2;

export function UnauthorizedDevice() {
	const navigation = useNavigation<TAuthStackNavigationProp>();
	const route = useRoute<AuthRouteProp<"unauthorizedDevice">>();
	const insets = useSafeAreaInsets();
	const { email, password } = route.params;

	const [status, setStatus] =
		useState<UnauthorizedDeviceStatus>("unauthorized");
	const [feedbackMessage, setFeedbackMessage] = useState("");
	const [errorMessage, setErrorMessage] = useState("");

	const isRequesting = status === "requesting";
	const isCompleted =
		status === "requested" || status === "alreadyAuthorized";

	const requestDeviceSwap = useCallback(async () => {
		if (status === "requesting") {
			return;
		}

		const targetEmail = email.trim();
		if (!targetEmail || !password) {
			setErrorMessage(
				"Informe seu e-mail e senha para solicitar a troca de dispositivo.",
			);
			return;
		}

		setStatus("requesting");
		setErrorMessage("");
		setFeedbackMessage("");

		try {
			const deviceId = await getDeviceId();
			await userService.requestDeviceSwap({
				email: targetEmail,
				password,
				deviceId,
			});

			setStatus("requested");
			setFeedbackMessage(
				"Solicitação enviada com sucesso! Acesse o aplicativo no dispositivo atualmente autorizado em Conta > Perfil > Dispositivos para aprovar a troca.",
			);
		} catch (error) {
			if (error instanceof ApiError && error.status === 409) {
				const msg = error.message.toLowerCase();
				if (
					msg.includes("já autorizado") ||
					msg.includes("ja autorizado")
				) {
					setStatus("alreadyAuthorized");
					setFeedbackMessage(
						"Este dispositivo já está autorizado para esta conta. Tente fazer login novamente.",
					);
					return;
				}

				setStatus("unauthorized");
				setErrorMessage(error.message);
				return;
			}

			setStatus("unauthorized");
			setErrorMessage(
				error instanceof Error
					? error.message
					: "Não foi possível solicitar a troca de dispositivo.",
			);
		}
	}, [email, password, status]);

	const title =
		status === "requested"
			? "Solicitação enviada"
			: status === "alreadyAuthorized"
				? "Dispositivo já autorizado"
				: "Dispositivo não autorizado";

	const description = isCompleted
		? feedbackMessage
		: "Este dispositivo não está autorizado a acessar esta conta. Solicite a troca de dispositivo para liberar o acesso.";

	const badgeBackgroundColor =
		status === "requested"
			? "rgba(47, 143, 107, 0.2)"
			: status === "alreadyAuthorized"
				? "rgba(53, 107, 125, 0.25)"
				: "rgba(239, 68, 68, 0.18)";

	return (
		<ScreenBackground>
			<Header
				colorButtons="white"
				disabled={isRequesting}
				onGoBack={() => navigation.goBack()}
				variant="goBack"
			/>

			<ScrollView
				contentContainerStyle={{
					flexGrow: 1,
					justifyContent: "center",
					paddingHorizontal: theme.spacing.s24,
					paddingVertical: theme.spacing.s24,
				}}
				showsVerticalScrollIndicator={false}
			>
				<Box gap="s16">
					<Box
						alignItems="center"
						borderRadius="s50"
						height={BADGE_SIZE}
						justifyContent="center"
						style={{ backgroundColor: badgeBackgroundColor }}
						width={BADGE_SIZE}
					>
						<Icon
							color={
								status === "requested"
									? "success"
									: status === "alreadyAuthorized"
										? "primaryMuted"
										: "error"
							}
							icon={isCompleted ? "Check" : "Smartphone"}
							size={BADGE_ICON_SIZE}
							strokeWidth={ICON_STROKE_WIDTH}
						/>
					</Box>

					<Box gap="s8">
						<Text color="white" fontWeight="bold" preset="headline_24/32">
							{title}
						</Text>
						<Text color="whiteMuted" fontWeight="regular" preset="body_14/20">
							{description}
						</Text>
					</Box>

					{errorMessage ? (
						<Text color="error" fontWeight="medium" preset="body_12/16">
							{errorMessage}
						</Text>
					) : null}
				</Box>
			</ScrollView>

			<Box
				gap="s12"
				paddingHorizontal="s24"
				paddingTop="s16"
				style={{
					paddingBottom: Math.max(insets.bottom, theme.spacing.s24),
				}}
			>
				{isCompleted ? (
					<Button
						onPress={() => navigation.goBack()}
						title="Voltar para o login"
					/>
				) : (
					<>
						<Button
							disabled={isRequesting}
							onPress={() => {
								void requestDeviceSwap();
							}}
							title={
								isRequesting
									? "Solicitando..."
									: "Solicitar troca de dispositivo"
							}
						/>
						<Button
							disabled={isRequesting}
							onPress={() => navigation.goBack()}
							title="Voltar para o login"
							variant="createAccount"
						/>
					</>
				)}
			</Box>
		</ScreenBackground>
	);
}
