import { useNavigation } from "@react-navigation/native";

import { Box } from "@components/Box";
import { Button } from "@components/Button";
import { EmailDomainSuggestions } from "@components/EmailDomainSuggestions";
import { FormField } from "@components/FormField";
import { Header } from "@components/Header";
import { KeyboardScreen } from "@components/KeyboardScreen";
import { PasswordRulesList } from "@components/PasswordRulesList";
import { ProcessStatus } from "@components/ProcessStatus";
import { ScreenBackground } from "@components/ScreenBackground";
import { Text } from "@components/Text";
import { useCreateAccount } from "@hooks/useCreateAccount";
import type { TAuthStackNavigationProp } from "@routes/types";
import type { CreateAccountStep } from "@store/types/TCreateAccount";
import {
	applyEmailDomain,
	getEmailDomainSuggestions,
} from "@utils/emailDomainSuggestions";
import {
	CREATE_ACCOUNT_PROCESSING_DURATION_MS,
	CREATE_ACCOUNT_PROCESSING_MESSAGE_INTERVAL_MS,
	CREATE_ACCOUNT_PROCESSING_MESSAGES,
} from "@utils/processingMessages";

import { STEP_FIELDS } from "./types/stepFields";

export function CreateAccount() {
	const navigation = useNavigation<TAuthStackNavigationProp>();
	const {
		fullName,
		email,
		password,
		confirmPassword,
		step,
		stepIndex,
		stepCount,
		isSubmitting,
		errorMessage,
		resultStatus,
		resultMessage,
		hasResult,
		canContinue,
		passwordRules,
		setFullName,
		setEmail,
		setPassword,
		setConfirmPassword,
		goNext,
		goBack,
		goToLogin,
		submitRegister,
	} = useCreateAccount({
		onBackPress: () => navigation.navigate("login"),
	});

	const field = STEP_FIELDS[step];
	const valueByStep: Record<CreateAccountStep, string> = {
		fullName,
		email,
		password,
		confirmPassword,
	};
	const onChangeByStep: Record<CreateAccountStep, (value: string) => void> = {
		fullName: setFullName,
		email: setEmail,
		password: setPassword,
		confirmPassword: setConfirmPassword,
	};
	const isPasswordStep = step === "password" || step === "confirmPassword";
	const isSuccess = resultStatus === "success";
	const emailDomainSuggestions =
		step === "email" ? getEmailDomainSuggestions(email) : [];

	const handleSelectEmailDomain = (domain: string) => {
		setEmail(applyEmailDomain(email, domain));
	};

	if (isSubmitting) {
		return (
			<ScreenBackground variant="light">
				<ProcessStatus
					messageIntervalMs={CREATE_ACCOUNT_PROCESSING_MESSAGE_INTERVAL_MS}
					messages={CREATE_ACCOUNT_PROCESSING_MESSAGES}
					minDurationMs={CREATE_ACCOUNT_PROCESSING_DURATION_MS}
					onReady={submitRegister}
					title="Abrindo sua conta"
					variant="light"
				/>
			</ScreenBackground>
		);
	}

	if (hasResult) {
		return (
			<ScreenBackground variant="light">
				<KeyboardScreen
					testID="create-account-result-keyboard-screen"
					footer={
						<Box paddingHorizontal="s24" paddingTop="s16">
							<Button onPress={goToLogin} title="Ir para o login" />
						</Box>
					}
				>
					<Box paddingHorizontal="s24" paddingTop="s32">
						<Text
							color={isSuccess ? "textPrimary" : "error"}
							fontWeight="bold"
							preset="headline_24/32"
						>
							{isSuccess
								? "Conta criada"
								: "Não foi possível criar a conta"}
						</Text>
						<Text
							color={isSuccess ? "textSecondary" : "error"}
							fontWeight="regular"
							marginTop="s12"
							preset="body_14/20"
						>
							{resultMessage}
						</Text>
					</Box>
				</KeyboardScreen>
			</ScreenBackground>
		);
	}

	return (
		<ScreenBackground variant="light">
			<Header
				variant="progressAndGoBack"
				onGoBack={goBack}
				progressCurrent={stepIndex}
				progressTotal={stepCount}
			/>

			<KeyboardScreen
				testID="create-account-keyboard-screen"
				footer={
					<Box paddingHorizontal="s24" paddingTop="s16">
						<Button
							disabled={isSubmitting || !canContinue}
							onPress={goNext}
							title="Continuar"
						/>
					</Box>
				}
			>
				<Box paddingHorizontal="s24" paddingTop="s32">
					<Text color="textPrimary" fontWeight="bold" preset="headline_24/32">
						Criar conta
					</Text>
					<Text
						color="textSecondary"
						fontWeight="regular"
						marginTop="s8"
						preset="body_14/20"
					>
						{field.subtitle}
					</Text>

					<Box marginTop="s32">
						<FormField
							key={step}
							autoCapitalize={field.autoCapitalize}
							autoComplete={field.autoComplete}
							autoCorrect={field.autoCorrect ?? false}
							keyboardType={field.keyboardType}
							label={field.label}
							labelColor="textSecondary"
							onChangeText={onChangeByStep[step]}
							onSubmitEditing={goNext}
							placeholder={field.placeholder}
							returnKeyType="done"
							secureTextEntry={field.secureTextEntry}
							showPasswordToggle={isPasswordStep}
							spellCheck={field.autoCorrect ?? false}
							textContentType={field.textContentType}
							value={valueByStep[step]}
						/>
					</Box>

					{step === "email" ? (
						<EmailDomainSuggestions
							onSelect={handleSelectEmailDomain}
							suggestions={emailDomainSuggestions}
						/>
					) : null}

					{step === "password" ? (
						<PasswordRulesList rules={passwordRules} />
					) : null}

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
				</Box>
			</KeyboardScreen>
		</ScreenBackground>
	);
}
