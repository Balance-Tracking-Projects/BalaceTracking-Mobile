import { Box } from "@components/Box";
import { Button } from "@components/Button";
import { Text } from "@components/Text";

const DIVIDER_HEIGHT = 1;

type LoginFooterProps = {
	canSubmit: boolean;
	isSubmitting: boolean;
	isKeyboardVisible: boolean;
	isBiometricEnabled: boolean;
	onSubmit: () => void;
	onCreateAccount: () => void;
	onBiometricLogin: () => void;
};

export function LoginFooter({
	canSubmit,
	isSubmitting,
	isKeyboardVisible,
	isBiometricEnabled,
	onSubmit,
	onCreateAccount,
	onBiometricLogin,
}: LoginFooterProps) {
	return (
		<Box gap="s12" paddingHorizontal="s24" paddingTop="s16">
			<Button disabled={!canSubmit} onPress={onSubmit} title="Entrar" />
			{isBiometricEnabled ? (
				<Button
					disabled={isSubmitting}
					onPress={onBiometricLogin}
					title="Entrar com biometria"
					variant="createAccount"
				/>
			) : null}
			{!isKeyboardVisible ? (
				<>
					<Box alignItems="center" flexDirection="row" gap="s12">
						<Box
							backgroundColor="whiteSubtle"
							flex={1}
							height={DIVIDER_HEIGHT}
						/>
						<Text color="whiteMuted" fontWeight="medium" preset="body_12/16">
							ou
						</Text>
						<Box
							backgroundColor="whiteSubtle"
							flex={1}
							height={DIVIDER_HEIGHT}
						/>
					</Box>
					<Button
						disabled={isSubmitting}
						onPress={onCreateAccount}
						title="Criar conta"
						variant="createAccount"
					/>
				</>
			) : null}
		</Box>
	);
}
