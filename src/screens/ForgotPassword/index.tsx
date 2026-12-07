import { type RouteProp, useNavigation, useRoute } from "@react-navigation/native";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Button } from "@components/Button";
import { DeviceSwapBanner } from "@components/DeviceSwapBanner";
import { EmailDomainSuggestions } from "@components/EmailDomainSuggestions";
import { FormField } from "@components/FormField";
import { Header } from "@components/Header";
import { KeyboardScreen } from "@components/KeyboardScreen";
import { ScreenBackground } from "@components/ScreenBackground";
import { Text } from "@components/Text";
import { useForgotPassword } from "@hooks/useForgotPassword";
import type { TAuthProps, TAuthStackNavigationProp } from "@routes/types";
import { theme } from "@theme/theme";
import {
	applyEmailDomain,
	getEmailDomainSuggestions,
} from "@utils/emailDomainSuggestions";
import { isValidEmail } from "@utils/isValidEmail";
import {
	ACCESS_CODE_LENGTH,
	MAX_RESET_EMAIL_LENGTH,
} from "@utils/newPasswordValidation";

export function ForgotPassword() {
	const navigation = useNavigation<TAuthStackNavigationProp>();
	const route = useRoute<RouteProp<TAuthProps, "forgotPassword">>();

	const {
		step,
		email,
		code,
		isSubmitting,
		errorMessage,
		feedbackMessage,
		cooldownSeconds,
		deviceSwapStatus,
		deviceSwapFeedback,
		deviceSwapError,
		canRequestCode,
		canSubmitCode,
		setEmail,
		setCode,
		requestCode,
		goToEnterCode,
		submitCode,
		requestDeviceSwap,
		goBack,
	} = useForgotPassword({
		initialEmail: route.params?.email,
		onBackToLogin: () => navigation.goBack(),
	});

	const emailDomainSuggestions =
		step === "requestCode" ? getEmailDomainSuggestions(email) : [];
	const canJumpToCode = isValidEmail(email.trim()) && !isSubmitting;

	const handleSelectEmailDomain = (domain: string) => {
		setEmail(applyEmailDomain(email, domain));
	};

	const footer =
		step === "requestCode" ? (
			<Box gap="s12" paddingHorizontal="s24" paddingTop="s16">
				<Button
					disabled={!canRequestCode}
					onPress={() => {
						void requestCode();
					}}
					title={isSubmitting ? "Enviando..." : "Enviar código"}
				/>
				{canJumpToCode ? (
					<TouchableOpacityBox
						accessibilityLabel="Já tenho um código"
						accessibilityRole="button"
						alignItems="center"
						disabled={isSubmitting}
						hitSlop={theme.spacing.s8}
						onPress={goToEnterCode}
						paddingVertical="s8"
					>
						<Text color="primary" fontWeight="semibold" preset="body_14/20">
							Já tenho um código
						</Text>
					</TouchableOpacityBox>
				) : null}
			</Box>
		) : (
			<Box paddingHorizontal="s24" paddingTop="s16">
				<Button
					disabled={!canSubmitCode}
					onPress={() => {
						void submitCode();
					}}
					title={isSubmitting ? "Entrando..." : "Entrar com código"}
				/>
			</Box>
		);

	return (
		<ScreenBackground variant="light">
			<Header
				disabled={isSubmitting}
				onGoBack={goBack}
				progressCurrent={step === "requestCode" ? 0 : 1}
				progressTotal={2}
				variant="progressAndGoBack"
			/>

			<KeyboardScreen
				footer={footer}
				testID="forgot-password-keyboard-screen"
			>
				<Box paddingHorizontal="s24" paddingTop="s32">
					{step === "requestCode" ? (
						<>
							<Text
								color="textPrimary"
								fontWeight="bold"
								preset="headline_24/32"
							>
								Esqueci minha senha
							</Text>
							<Text
								color="textSecondary"
								fontWeight="regular"
								marginTop="s8"
								preset="body_14/20"
							>
								Informe o e-mail da sua conta para receber um código numérico de
								6 dígitos.
							</Text>

							<Box marginTop="s32">
								<FormField
									autoCapitalize="none"
									autoComplete="email"
									autoCorrect={false}
									icon="Mail"
									keyboardType="email-address"
									label="E-mail"
									labelColor="textSecondary"
									maxLength={MAX_RESET_EMAIL_LENGTH}
									onChangeText={setEmail}
									onSubmitEditing={() => {
										void requestCode();
									}}
									placeholder="Digite seu e-mail"
									returnKeyType="done"
									spellCheck={false}
									textContentType="emailAddress"
									value={email}
								/>
							</Box>

							<EmailDomainSuggestions
								onSelect={handleSelectEmailDomain}
								suggestions={emailDomainSuggestions}
							/>

							{errorMessage ? (
								<Text
									color="error"
									fontWeight="medium"
									marginTop="s12"
									preset="body_12/16"
								>
									{errorMessage}
								</Text>
							) : null}
						</>
					) : (
						<>
							<Text
								color="textPrimary"
								fontWeight="bold"
								preset="headline_24/32"
							>
								Digite o código de acesso
							</Text>

							<Box
								backgroundColor="surface"
								borderColor="border"
								borderRadius="s16"
								borderWidth={1}
								gap="s6"
								marginTop="s16"
								padding="s14"
							>
								{feedbackMessage ? (
									<Text
										color="textPrimary"
										fontWeight="semibold"
										preset="body_14/20"
									>
										{feedbackMessage}
									</Text>
								) : null}
								<Text
									color="textSecondary"
									fontWeight="regular"
									preset="body_12/16"
								>
									{`O código de 6 dígitos enviado para ${email.trim()} é válido por 15 minutos e de uso único.`}
								</Text>
							</Box>

							<Box marginTop="s24">
								<FormField
									autoCapitalize="none"
									autoComplete="one-time-code"
									autoCorrect={false}
									icon="LockKeyhole"
									keyboardType="number-pad"
									label="Código de 6 dígitos"
									labelColor="textSecondary"
									maxLength={ACCESS_CODE_LENGTH}
									onChangeText={setCode}
									onSubmitEditing={() => {
										void submitCode();
									}}
									placeholder="000000"
									returnKeyType="done"
									textContentType="oneTimeCode"
									value={code}
								/>
							</Box>

							{errorMessage ? (
								<Text
									color="error"
									fontWeight="medium"
									marginTop="s12"
									preset="body_12/16"
								>
									{errorMessage}
								</Text>
							) : null}

							{deviceSwapStatus !== "idle" ? (
								<Box marginTop="s16">
									<DeviceSwapBanner
										errorMessage={deviceSwapError}
										feedbackMessage={deviceSwapFeedback}
										onRequestSwap={() => {
											void requestDeviceSwap();
										}}
										status={deviceSwapStatus}
									/>
								</Box>
							) : null}

							<Box alignItems="center" marginTop="s20">
								<TouchableOpacityBox
									accessibilityLabel="Reenviar código"
									accessibilityRole="button"
									disabled={cooldownSeconds > 0 || isSubmitting}
									hitSlop={theme.spacing.s8}
									onPress={() => {
										void requestCode();
									}}
									paddingVertical="s8"
								>
									<Text
										color={
											cooldownSeconds > 0 || isSubmitting
												? "textSecondary"
												: "primary"
										}
										fontWeight="semibold"
										preset="body_14/20"
									>
										{cooldownSeconds > 0
											? `Reenviar código em ${cooldownSeconds}s`
											: "Reenviar código"}
									</Text>
								</TouchableOpacityBox>
							</Box>
						</>
					)}
				</Box>
			</KeyboardScreen>
		</ScreenBackground>
	);
}
