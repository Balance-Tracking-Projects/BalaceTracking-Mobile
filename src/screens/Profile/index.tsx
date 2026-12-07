import { useNavigation } from "@react-navigation/native";
import { ActivityIndicator, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Header } from "@components/Header";
import { Icon } from "@components/Icon";
import { ScreenBackground } from "@components/ScreenBackground";
import { Text } from "@components/Text";
import { useProfileBiometric } from "@hooks/useProfileBiometric";
import type { TAppStackNavigationProp } from "@routes/types";
import { userStore } from "@store/userStore";
import { theme } from "@theme/theme";

const ROW_ICON_SIZE = theme.spacing.s16;
const ICON_STROKE_WIDTH = 2;

export function Profile() {
	const navigation = useNavigation<TAppStackNavigationProp>();
	const insets = useSafeAreaInsets();
	const name = userStore((state) => state.name);
	const firstName = userStore((state) => state.firstName);
	const email = userStore((state) => state.email);

	const displayName = name.trim() || firstName.trim() || "—";

	const {
		isLoading: isBiometricLoading,
		isSubmitting: isBiometricSubmitting,
		isBiometricRegistered,
		errorMessage: biometricErrorMessage,
		successMessage: biometricSuccessMessage,
		registerOrReregisterBiometric,
	} = useProfileBiometric();

	const biometricLabel = isBiometricRegistered
		? "Recadastrar biometria"
		: "Cadastrar biometria";

	return (
		<ScreenBackground variant="light">
			<Header onGoBack={() => navigation.goBack()} variant="goBack" />
			<ScrollView
				contentContainerStyle={{
					flexGrow: 1,
					paddingBottom: Math.max(insets.bottom, theme.spacing.s32),
				}}
				showsVerticalScrollIndicator={false}
				testID="profile-keyboard-screen"
			>
				<Box gap="s20" paddingHorizontal="s24" paddingTop="s16">
					<Box>
						<Text color="textPrimary" fontWeight="bold" preset="headline_24/32">
							Perfil
						</Text>
						<Text
							color="textSecondary"
							fontWeight="regular"
							marginTop="s8"
							preset="body_14/20"
						>
							Dados da sua conta e configurações de segurança.
						</Text>
					</Box>

					<Box gap="s8">
						<Text
							color="neutral__07"
							fontWeight="semibold"
							paddingHorizontal="s4"
							preset="body_12/14"
						>
							Dados pessoais
						</Text>
						<Box
							backgroundColor="surface"
							borderColor="border"
							borderRadius="s16"
							borderWidth={1}
							overflow="hidden"
						>
							<Box paddingHorizontal="s16" paddingVertical="s14">
								<Text color="textSecondary" fontWeight="medium" preset="body_12/14">
									Nome
								</Text>
								<Text
									color="textPrimary"
									fontWeight="semibold"
									marginTop="s2"
									preset="body_14/20"
								>
									{displayName}
								</Text>
							</Box>
							<Box backgroundColor="border" height={1} marginHorizontal="s16" />
							<Box paddingHorizontal="s16" paddingVertical="s14">
								<Text color="textSecondary" fontWeight="medium" preset="body_12/14">
									E-mail
								</Text>
								<Text
									color="textPrimary"
									fontWeight="semibold"
									marginTop="s2"
									preset="body_14/20"
								>
									{email || "—"}
								</Text>
							</Box>
						</Box>
					</Box>

					<Box gap="s8">
						<Text
							color="neutral__07"
							fontWeight="semibold"
							paddingHorizontal="s4"
							preset="body_12/14"
						>
							Segurança
						</Text>
						<Box
							backgroundColor="surface"
							borderColor="border"
							borderRadius="s16"
							borderWidth={1}
							overflow="hidden"
						>
							<TouchableOpacityBox
								accessibilityLabel="Alterar senha"
								accessibilityRole="button"
								activeOpacity={0.85}
								alignItems="center"
								flexDirection="row"
								justifyContent="space-between"
								onPress={() => navigation.navigate("changePassword")}
								paddingHorizontal="s16"
								paddingVertical="s14"
							>
								<Text
									color="textPrimary"
									fontWeight="medium"
									preset="body_14/20"
								>
									Alterar senha
								</Text>
								<Icon
									color="neutral__06"
									icon="ChevronRight"
									size={ROW_ICON_SIZE}
									strokeWidth={ICON_STROKE_WIDTH}
								/>
							</TouchableOpacityBox>

							<Box backgroundColor="border" height={1} marginHorizontal="s16" />

							<TouchableOpacityBox
								accessibilityLabel={biometricLabel}
								accessibilityRole="button"
								activeOpacity={0.85}
								alignItems="center"
								disabled={isBiometricLoading || isBiometricSubmitting}
								flexDirection="row"
								justifyContent="space-between"
								onPress={() => {
									void registerOrReregisterBiometric();
								}}
								paddingHorizontal="s16"
								paddingVertical="s14"
							>
								<Text
									color="textPrimary"
									fontWeight="medium"
									preset="body_14/20"
								>
									{biometricLabel}
								</Text>
								{isBiometricSubmitting ? (
									<ActivityIndicator color={theme.colors.primary} size="small" />
								) : (
									<Icon
										color="neutral__06"
										icon="ChevronRight"
										size={ROW_ICON_SIZE}
										strokeWidth={ICON_STROKE_WIDTH}
									/>
								)}
							</TouchableOpacityBox>

							<Box backgroundColor="border" height={1} marginHorizontal="s16" />

							<TouchableOpacityBox
								accessibilityLabel="Dispositivos"
								accessibilityRole="button"
								activeOpacity={0.85}
								alignItems="center"
								flexDirection="row"
								justifyContent="space-between"
								onPress={() => navigation.navigate("devices")}
								paddingHorizontal="s16"
								paddingVertical="s14"
							>
								<Text
									color="textPrimary"
									fontWeight="medium"
									preset="body_14/20"
								>
									Dispositivos
								</Text>
								<Icon
									color="neutral__06"
									icon="ChevronRight"
									size={ROW_ICON_SIZE}
									strokeWidth={ICON_STROKE_WIDTH}
								/>
							</TouchableOpacityBox>
						</Box>

						{biometricErrorMessage ? (
							<Text
								color="error"
								fontWeight="medium"
								marginTop="s4"
								paddingHorizontal="s4"
								preset="body_12/14"
							>
								{biometricErrorMessage}
							</Text>
						) : null}

						{biometricSuccessMessage ? (
							<Text
								color="success"
								fontWeight="medium"
								marginTop="s4"
								paddingHorizontal="s4"
								preset="body_12/14"
							>
								{biometricSuccessMessage}
							</Text>
						) : null}
					</Box>
				</Box>
			</ScrollView>
		</ScreenBackground>
	);
}
