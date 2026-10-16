import { useNavigation, useRoute } from "@react-navigation/native";

import { Box } from "@components/Box";
import { Button } from "@components/Button";
import { FormField } from "@components/FormField";
import { Header } from "@components/Header";
import { KeyboardScreen } from "@components/KeyboardScreen";
import { ScreenBackground } from "@components/ScreenBackground";
import { Text } from "@components/Text";
import { useSetMonthlyBudget } from "@hooks/useSetMonthlyBudget";
import type { AppRouteProp, TAppStackNavigationProp } from "@routes/types";

export function SetMonthlyBudget() {
	const navigation = useNavigation<TAppStackNavigationProp>();
	const route = useRoute<AppRouteProp<"setMonthlyBudget">>();
	const { month, year, budget } = route.params;
	const {
		budgetDisplay,
		isSubmitting,
		errorMessage,
		canSubmit,
		setBudget,
		submit,
	} = useSetMonthlyBudget({
		month,
		year,
		initialBudget: budget,
		onSuccess: () => navigation.goBack(),
	});

	return (
		<ScreenBackground variant="light">
			<Header
				disabled={isSubmitting}
				onGoBack={() => navigation.goBack()}
				variant="goBack"
			/>
			<KeyboardScreen
				testID="set-monthly-budget-keyboard-screen"
				footer={
					<Box paddingHorizontal="s24" paddingTop="s16">
						<Button
							disabled={!canSubmit}
							onPress={() => {
								void submit();
							}}
							title={isSubmitting ? "Salvando..." : "Salvar"}
						/>
					</Box>
				}
			>
				<Box paddingHorizontal="s24" paddingTop="s16">
					<Text color="textPrimary" fontWeight="bold" preset="headline_24/32">
						Orçamento mensal
					</Text>
					<Text
						color="textSecondary"
						fontWeight="regular"
						marginTop="s8"
						preset="body_14/20"
					>
						Defina um limite mensal para acompanhar seus gastos.
					</Text>

					<Box marginTop="s32">
						<FormField
							keyboardType="number-pad"
							label="LIMITE (R$)"
							onChangeText={setBudget}
							placeholder="R$ 0,00"
							value={budgetDisplay}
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
