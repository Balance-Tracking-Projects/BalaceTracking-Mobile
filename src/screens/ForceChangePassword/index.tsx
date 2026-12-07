import { useNavigation } from "@react-navigation/native";
import { useEffect } from "react";
import { BackHandler } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Button } from "@components/Button";
import { FormField } from "@components/FormField";
import { KeyboardScreen } from "@components/KeyboardScreen";
import { PasswordRulesList } from "@components/PasswordRulesList";
import { ScreenBackground } from "@components/ScreenBackground";
import { Text } from "@components/Text";
import { useForceChangePassword } from "@hooks/useForceChangePassword";
import type { TAppStackNavigationProp } from "@routes/types";
import { theme } from "@theme/theme";
import { MAX_NEW_PASSWORD_LENGTH } from "@utils/newPasswordValidation";

export function ForceChangePassword() {
	const navigation = useNavigation<TAppStackNavigationProp>();
	const insets = useSafeAreaInsets();
	const {
		newPassword,
		confirmPassword,
		isSubmitting,
		errorMessage,
		validation,
		canSubmit,
		setNewPassword,
		setConfirmPassword,
		submit,
		signOut,
	} = useForceChangePassword({
		onComplete: (nextRoute) => {
			if (nextRoute === "appTabNavigator") {
				navigation.replace("appTabNavigator", { screen: "home" });
				return;
			}
			navigation.replace(nextRoute);
		},
	});

	useEffect(() => {
		const subscription = BackHandler.addEventListener(
			"hardwareBackPress",
			() => true,
		);

		return () => subscription.remove();
	}, []);

	return (
		<ScreenBackground>
			<KeyboardScreen testID="force-change-password-keyboard-screen">
				<Box
					flex={1}
					justifyContent="space-between"
					paddingHorizontal="s24"
					paddingTop="s32"
					style={{ paddingBottom: Math.max(insets.bottom, theme.spacing.s24) }}
				>
					<Box>
						<Text color="white" fontWeight="bold" preset="headline_24/32">
							Definir nova senha
						</Text>
						<Text
							color="whiteMuted"
							fontWeight="regular"
							marginBottom="s28"
							marginTop="s12"
							preset="body_14/20"
						>
							Para proteger sua conta, defina uma nova senha antes de continuar.
						</Text>

						<Box gap="s16">
							<Box gap="s6">
								<FormField
									autoCapitalize="none"
									autoComplete="new-password"
									autoCorrect={false}
									icon="LockKeyhole"
									label="Nova senha"
									labelColor="white"
									maxLength={MAX_NEW_PASSWORD_LENGTH}
									onChangeText={setNewPassword}
									placeholder="********"
									secureTextEntry
									showPasswordToggle
									textContentType="newPassword"
									value={newPassword}
									variant="dark"
								/>
								<PasswordRulesList
									rules={validation.passwordRules}
									variant="dark"
								/>
								{validation.passwordError ? (
									<Text color="error" fontWeight="medium" preset="body_12/16">
										{validation.passwordError}
									</Text>
								) : null}
							</Box>

							<Box gap="s6">
								<FormField
									autoCapitalize="none"
									autoComplete="new-password"
									autoCorrect={false}
									icon="LockKeyhole"
									label="Confirmar nova senha"
									labelColor="white"
									maxLength={MAX_NEW_PASSWORD_LENGTH}
									onChangeText={setConfirmPassword}
									onSubmitEditing={() => {
										void submit();
									}}
									placeholder="Repita a nova senha"
									returnKeyType="done"
									secureTextEntry
									showPasswordToggle
									textContentType="newPassword"
									value={confirmPassword}
									variant="dark"
								/>
								{validation.confirmError ? (
									<Text color="error" fontWeight="medium" preset="body_12/16">
										{validation.confirmError}
									</Text>
								) : null}
							</Box>
						</Box>

						{errorMessage ? (
							<Text
								color="error"
								fontWeight="medium"
								marginTop="s16"
								preset="body_12/16"
							>
								{errorMessage}
							</Text>
						) : null}
					</Box>

					<Box gap="s12" marginTop="s24">
						<Button
							disabled={!canSubmit}
							onPress={() => {
								void submit();
							}}
							title={isSubmitting ? "Salvando..." : "Salvar nova senha"}
						/>
						<TouchableOpacityBox
							accessibilityLabel="Sair da conta"
							accessibilityRole="button"
							alignItems="center"
							disabled={isSubmitting}
							onPress={signOut}
							paddingVertical="s8"
						>
							<Text color="whiteMuted" fontWeight="medium" preset="body_14/20">
								Sair da conta
							</Text>
						</TouchableOpacityBox>
					</Box>
				</Box>
			</KeyboardScreen>
		</ScreenBackground>
	);
}
