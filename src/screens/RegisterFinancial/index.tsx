import { useNavigation } from "@react-navigation/native";

import { Box } from "@components/Box";
import { Button } from "@components/Button";
import { FormField } from "@components/FormField";
import { KeyboardScreen } from "@components/KeyboardScreen";
import { ScreenBackground } from "@components/ScreenBackground";
import { Text } from "@components/Text";
import { useRegisterFinancial } from "@hooks/useRegisterFinancial";
import type { TAppStackNavigationProp } from "@routes/types";
import { tabPageStore } from "@store/tabPageStore";

export function RegisterFinancial() {
	const navigation = useNavigation<TAppStackNavigationProp>();
	const {
		salaryDisplay,
		balanceDisplay,
		isSubmitting,
		errorMessage,
		canSubmit,
		setSalary,
		setBalance,
		submit,
	} = useRegisterFinancial({
		onSuccess: () => {
			tabPageStore.getState().showPage("chat");
			navigation.replace("appTabNavigator");
		},
	});

	return (
		<ScreenBackground>
			<KeyboardScreen
				testID="register-financial-keyboard-screen"
				footer={
					<Box paddingHorizontal="s24" paddingTop="s16">
						<Button
							disabled={!canSubmit}
							onPress={submit}
							title={isSubmitting ? "Salvando..." : "Continuar"}
						/>
					</Box>
				}
			>
				<Box paddingHorizontal="s24" paddingTop="s32">
					<Text color="white" fontWeight="bold" preset="headline_24/32">
						Seus dados financeiros
					</Text>
					<Text
						color="whiteMuted"
						fontWeight="regular"
						marginBottom="s28"
						marginTop="s12"
						preset="body_14/20"
					>
						Informe seu salário líquido e o saldo atual em conta para
						começarmos a organizar seus gastos.
					</Text>

					<Box gap="s16">
						<FormField
							icon="CircleDollarSign"
							keyboardType="number-pad"
							label="Salário líquido"
							labelColor="white"
							onChangeText={setSalary}
							placeholder="R$ 0,00"
							value={salaryDisplay}
							variant="dark"
						/>
						<FormField
							icon="CircleDollarSign"
							keyboardType="number-pad"
							label="Saldo em conta"
							labelColor="white"
							onChangeText={setBalance}
							placeholder="R$ 0,00"
							value={balanceDisplay}
							variant="dark"
						/>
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
			</KeyboardScreen>
		</ScreenBackground>
	);
}
