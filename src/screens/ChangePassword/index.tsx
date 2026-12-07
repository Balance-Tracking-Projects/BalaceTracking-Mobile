import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Box } from "@components/Box";
import { Button } from "@components/Button";
import { FormField } from "@components/FormField";
import { Header } from "@components/Header";
import { KeyboardScreen } from "@components/KeyboardScreen";
import { PasswordRulesList } from "@components/PasswordRulesList";
import { ScreenBackground } from "@components/ScreenBackground";
import { Text } from "@components/Text";
import { useProfilePassword } from "@hooks/useProfilePassword";
import type { TAppStackNavigationProp } from "@routes/types";
import { theme } from "@theme/theme";
import { MAX_NEW_PASSWORD_LENGTH } from "@utils/newPasswordValidation";

export function ChangePassword() {
	const navigation = useNavigation<TAppStackNavigationProp>();
	const insets = useSafeAreaInsets();
	const {
		newPassword,
		confirmPassword,
		isSubmitting,
		errorMessage,
		successMessage,
		validation,
		canSubmit,
		setNewPassword,
		setConfirmPassword,
		submit,
	} = useProfilePassword();

	return (
		<ScreenBackground variant="light">
			<Header
				disabled={isSubmitting}
				onGoBack={() => navigation.goBack()}
				variant="goBack"
			/>
			<KeyboardScreen testID="change-password-keyboard-screen">
				<Box
					flex={1}
					justifyContent="space-between"
					paddingHorizontal="s24"
					paddingTop="s16"
					style={{ paddingBottom: Math.max(insets.bottom, theme.spacing.s24) }}
				>
					<Box>
						<Text color="textPrimary" fontWeight="bold" preset="headline_24/32">
							Alterar senha
						</Text>
						<Text
							color="textSecondary"
							fontWeight="regular"
							marginTop="s8"
							preset="body_14/20"
						>
							Defina uma nova senha para sua conta.
						</Text>

						<Box
							backgroundColor="surface"
							borderColor="border"
							borderRadius="s16"
							borderWidth={1}
							gap="s14"
							marginTop="s24"
							padding="s16"
						>
							<Box gap="s6">
								<FormField
									autoCapitalize="none"
									autoComplete="new-password"
									autoCorrect={false}
									icon="LockKeyhole"
									label="Nova senha"
									labelColor="textSecondary"
									maxLength={MAX_NEW_PASSWORD_LENGTH}
									onChangeText={setNewPassword}
									placeholder="********"
									secureTextEntry
									showPasswordToggle
									textContentType="newPassword"
									value={newPassword}
								/>
								<PasswordRulesList rules={validation.passwordRules} />
								{validation.passwordError ? (
									<Text color="error" fontWeight="medium" preset="body_12/14">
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
									labelColor="textSecondary"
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
								/>
								{validation.confirmError ? (
									<Text color="error" fontWeight="medium" preset="body_12/14">
										{validation.confirmError}
									</Text>
								) : null}
							</Box>

							{errorMessage ? (
								<Text color="error" fontWeight="medium" preset="body_12/14">
									{errorMessage}
								</Text>
							) : null}

							{successMessage ? (
								<Text color="success" fontWeight="medium" preset="body_12/14">
									{successMessage}
								</Text>
							) : null}
						</Box>
					</Box>

					<Box marginTop="s24">
						<Button
							disabled={!canSubmit}
							onPress={() => {
								void submit();
							}}
							title={isSubmitting ? "Salvando..." : "Salvar nova senha"}
						/>
					</Box>
				</Box>
			</KeyboardScreen>
		</ScreenBackground>
	);
}
