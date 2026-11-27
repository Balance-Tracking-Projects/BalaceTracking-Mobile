import { useNavigation } from "@react-navigation/native";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Button } from "@components/Button";
import { FormField } from "@components/FormField";
import { KeyboardScreen } from "@components/KeyboardScreen";
import { ScreenBackground } from "@components/ScreenBackground";
import { Text } from "@components/Text";
import { useRegisterFinancial } from "@hooks/useRegisterFinancial";
import type { TAppStackNavigationProp } from "@routes/types";
import { tabPageStore } from "@store/tabPageStore";
import { setIgnoreSalaryScreen } from "@utils/ignoreSalaryScreen";

export function RegisterFinancial() {
	const navigation = useNavigation<TAppStackNavigationProp>();
	const goToApp = () => {
		tabPageStore.getState().showPage("chat");
		navigation.replace("appTabNavigator", { screen: "home" });
	};
	const {
		salaryDisplay,
		balanceDisplay,
		budgetDisplay,
		isSubmitting,
		errorMessage,
		canSubmit,
		setSalary,
		setBalance,
		setBudget,
		submit,
	} = useRegisterFinancial({
		onSuccess: goToApp,
	});

	const handleIgnore = async () => {
		await setIgnoreSalaryScreen(true);
		goToApp();
	};

	return (
		<ScreenBackground>
			<KeyboardScreen
				testID="register-financial-keyboard-screen"
				footer={
					<Box gap="s12" paddingHorizontal="s24" paddingTop="s16">
						<Button
							disabled={!canSubmit}
							onPress={submit}
							title={isSubmitting ? "Salvando..." : "Continuar"}
						/>
						<TouchableOpacityBox
							accessibilityRole="button"
							alignItems="center"
							disabled={isSubmitting}
							onPress={() => {
								void handleIgnore();
							}}
							paddingVertical="s8"
						>
							<Text
								color="whiteMuted"
								fontWeight="medium"
								preset="body_14/20"
							>
								Ignorar e não mostrar de novo
							</Text>
						</TouchableOpacityBox>
					</Box>
				}
			>
				<Box paddingHorizontal="s24" paddingTop="s32">
					<Text color="white" fontWeight="bold" preset="headline_24/32">
						Cadastre seus dados financeiros
					</Text>
					<Text
						color="whiteMuted"
						fontWeight="regular"
						marginBottom="s28"
						marginTop="s12"
						preset="body_14/20"
					>
						Informe salário, saldo e o orçamento mensal padrão para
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
						<FormField
							icon="CircleDollarSign"
							keyboardType="number-pad"
							label="Orçamento mensal padrão"
							labelColor="white"
							onChangeText={setBudget}
							placeholder="R$ 0,00"
							value={budgetDisplay}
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
