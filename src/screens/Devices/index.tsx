import { useNavigation } from "@react-navigation/native";
import * as Device from "expo-device";
import { ActivityIndicator, RefreshControl, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Box } from "@components/Box";
import { Button } from "@components/Button";
import { Header } from "@components/Header";
import { Icon } from "@components/Icon";
import { ScreenBackground } from "@components/ScreenBackground";
import { Text } from "@components/Text";
import { useDevices } from "@hooks/useDevices";
import type { TAppStackNavigationProp } from "@routes/types";
import { theme } from "@theme/theme";
import { formatApiDateTime } from "@utils/parseApiDateTime";

const DEVICE_BADGE_ICON_SIZE = 20;
const STATUS_ICON_SIZE = 14;
const CARD_ICON_SIZE = 18;
const ICON_STROKE_WIDTH = 2;

export function Devices() {
	const navigation = useNavigation<TAppStackNavigationProp>();
	const insets = useSafeAreaInsets();
	const {
		isLoading,
		isRefreshing,
		processingAction,
		isProcessing,
		authorizedDeviceId,
		isCurrentDeviceAuthorized,
		pendingRequest,
		errorMessage,
		feedbackMessage,
		refresh,
		acceptRequest,
		rejectRequest,
	} = useDevices();

	const deviceLabel = Device.modelName || "Este dispositivo";
	const requestedAtLabel = formatApiDateTime(pendingRequest?.createdDate);
	const expiresAtLabel = formatApiDateTime(pendingRequest?.expiresAt);

	return (
		<ScreenBackground variant="light">
			<Header
				disabled={isProcessing}
				onGoBack={() => navigation.goBack()}
				variant="goBack"
			/>
			<ScrollView
				contentContainerStyle={{
					flexGrow: 1,
					paddingBottom: Math.max(insets.bottom, theme.spacing.s32),
					paddingHorizontal: theme.spacing.s24,
					paddingTop: theme.spacing.s16,
				}}
				refreshControl={
					<RefreshControl
						colors={[theme.colors.primary]}
						onRefresh={refresh}
						refreshing={isRefreshing}
						tintColor={theme.colors.primary}
					/>
				}
				showsVerticalScrollIndicator={false}
			>
				<Box gap="s20">
					<Box>
						<Text color="textPrimary" fontWeight="bold" preset="headline_24/32">
							Dispositivos
						</Text>
						<Text
							color="textSecondary"
							fontWeight="regular"
							marginTop="s8"
							preset="body_14/20"
						>
							Gerencie o dispositivo autorizado e solicitações de troca da sua
							conta.
						</Text>
					</Box>

					{isLoading ? (
						<Box alignItems="center" gap="s12" marginTop="s40">
							<ActivityIndicator color={theme.colors.primary} size="large" />
							<Text color="textSecondary" fontWeight="medium" preset="body_14/20">
								Carregando dispositivos...
							</Text>
						</Box>
					) : (
						<>
							{feedbackMessage ? (
								<Box
									alignItems="center"
									backgroundColor="surface"
									borderColor="success"
									borderRadius="s14"
									borderWidth={1}
									flexDirection="row"
									gap="s10"
									padding="s14"
								>
									<Icon
										color="success"
										icon="Check"
										size={CARD_ICON_SIZE}
										strokeWidth={ICON_STROKE_WIDTH}
									/>
									<Box flex={1}>
										<Text
											color="textPrimary"
											fontWeight="medium"
											preset="body_12/16"
										>
											{feedbackMessage}
										</Text>
									</Box>
								</Box>
							) : null}

							{errorMessage ? (
								<Box
									backgroundColor="surface"
									borderColor="error"
									borderRadius="s14"
									borderWidth={1}
									gap="s10"
									padding="s14"
								>
									<Box alignItems="center" flexDirection="row" gap="s10">
										<Icon
											color="error"
											icon="CircleAlert"
											size={CARD_ICON_SIZE}
											strokeWidth={ICON_STROKE_WIDTH}
										/>
										<Box flex={1}>
											<Text
												color="error"
												fontWeight="medium"
												preset="body_12/16"
											>
												{errorMessage}
											</Text>
										</Box>
									</Box>
									{!authorizedDeviceId && !pendingRequest ? (
										<Button
											height={theme.spacing.s48}
											onPress={refresh}
											preset="outline"
											textPreset="body_14/20"
											title="Tentar novamente"
										/>
									) : null}
								</Box>
							) : null}

							<Box gap="s8">
								<Text
									color="neutral__07"
									fontWeight="semibold"
									paddingHorizontal="s4"
									preset="body_12/14"
								>
									Dispositivo atual
								</Text>
								<Box
									backgroundColor="surface"
									borderColor="border"
									borderRadius="s16"
									borderWidth={1}
									gap="s12"
									padding="s16"
								>
									<Box
										alignItems="center"
										flexDirection="row"
										gap="s12"
										justifyContent="space-between"
									>
										<Box alignItems="center" flex={1} flexDirection="row" gap="s12">
											<Box
												alignItems="center"
												backgroundColor="surfaceMuted"
												borderRadius="s12"
												height={theme.spacing.s40}
												justifyContent="center"
												width={theme.spacing.s40}
											>
												<Icon
													color="primary"
													icon="Smartphone"
													size={DEVICE_BADGE_ICON_SIZE}
													strokeWidth={ICON_STROKE_WIDTH}
												/>
											</Box>
											<Box flex={1}>
												<Text
													color="textPrimary"
													fontWeight="semibold"
													preset="body_14/20"
												>
													{deviceLabel}
												</Text>
												<Text
													color="textSecondary"
													fontWeight="regular"
													preset="body_12/16"
												>
													Dispositivo atual
												</Text>
											</Box>
										</Box>

										{isCurrentDeviceAuthorized ? (
											<Box
												alignItems="center"
												borderRadius="s50"
												flexDirection="row"
												gap="s4"
												paddingHorizontal="s10"
												paddingVertical="s6"
												style={{
													backgroundColor: "rgba(47, 143, 107, 0.14)",
												}}
											>
												<Icon
													color="success"
													icon="Check"
													size={STATUS_ICON_SIZE}
													strokeWidth={ICON_STROKE_WIDTH}
												/>
												<Text
													color="success"
													fontWeight="bold"
													preset="body_12/14"
												>
													Autorizado
												</Text>
											</Box>
										) : (
											<Box
												alignItems="center"
												backgroundColor="surfaceMuted"
												borderRadius="s50"
												paddingHorizontal="s10"
												paddingVertical="s6"
											>
												<Text
													color="textSecondary"
													fontWeight="semibold"
													preset="body_12/14"
												>
													Não autorizado
												</Text>
											</Box>
										)}
									</Box>
								</Box>
							</Box>

							{pendingRequest !== null ? (
								<Box
									backgroundColor="surface"
									borderColor="error"
									borderRadius="s16"
									borderWidth={1}
									gap="s14"
									padding="s16"
								>
									<Box alignItems="center" flexDirection="row" gap="s8">
										<Icon
											color="error"
											icon="CircleAlert"
											size={CARD_ICON_SIZE}
											strokeWidth={ICON_STROKE_WIDTH}
										/>
										<Box flex={1}>
											<Text
												color="textPrimary"
												fontWeight="bold"
												preset="body_16/24"
											>
												Solicitação de troca de dispositivo
											</Text>
										</Box>
									</Box>

									<Text
										color="textPrimary"
										fontWeight="regular"
										preset="body_14/20"
									>
										Confirmar troca de dispositivo para a conta? Você não poderá
										acessá-la novamente no dispositivo atual. Não aceite
										solicitações desconhecidas!
									</Text>

									{requestedAtLabel || expiresAtLabel ? (
										<Box
											backgroundColor="surfaceMuted"
											borderRadius="s12"
											gap="s8"
											padding="s12"
										>
											{requestedAtLabel ? (
												<Box gap="s2">
													<Text
														color="textSecondary"
														fontWeight="medium"
														preset="body_12/14"
													>
														Solicitado em
													</Text>
													<Text
														color="textPrimary"
														fontWeight="medium"
														preset="body_12/16"
													>
														{requestedAtLabel}
													</Text>
												</Box>
											) : null}

											{expiresAtLabel ? (
												<Box gap="s2">
													<Text
														color="textSecondary"
														fontWeight="medium"
														preset="body_12/14"
													>
														Expira em
													</Text>
													<Text
														color="textPrimary"
														fontWeight="medium"
														preset="body_12/16"
													>
														{expiresAtLabel}
													</Text>
												</Box>
											) : null}
										</Box>
									) : null}

									<Box gap="s10">
										<Button
											disabled={isProcessing}
											onPress={() => {
												void acceptRequest();
											}}
											title={
												processingAction === "accept"
													? "Confirmando..."
													: "Confirmar troca"
											}
										/>
										<Button
											disabled={isProcessing}
											onPress={() => {
												void rejectRequest();
											}}
											preset="outline"
											title={
												processingAction === "reject"
													? "Recusando..."
													: "Recusar"
											}
										/>
									</Box>
								</Box>
							) : !errorMessage ? (
								<Box
									backgroundColor="surface"
									borderColor="border"
									borderRadius="s16"
									borderWidth={1}
									padding="s16"
								>
									<Text
										color="textSecondary"
										fontWeight="regular"
										preset="body_14/20"
									>
										Nenhuma solicitação de troca pendente no momento.
									</Text>
								</Box>
							) : null}
						</>
					)}
				</Box>
			</ScrollView>
		</ScreenBackground>
	);
}
