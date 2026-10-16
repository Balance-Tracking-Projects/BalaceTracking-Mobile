import { Box } from "@components/Box";
import { Button } from "@components/Button";
import { Text } from "@components/Text";

const DIVIDER_HEIGHT = 1;

type LoginFooterProps = {
	canSubmit: boolean;
	isSubmitting: boolean;
	isKeyboardVisible: boolean;
	onSubmit: () => void;
	onCreateAccount: () => void;
};

export function LoginFooter({
	canSubmit,
	isSubmitting,
	isKeyboardVisible,
	onSubmit,
	onCreateAccount,
}: LoginFooterProps) {
	return (
		<Box gap="s12" paddingHorizontal="s24" paddingTop="s16">
			<Button disabled={!canSubmit} onPress={onSubmit} title="Entrar" />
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
