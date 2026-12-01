import { useNavigation } from "@react-navigation/native";
import { ActivityIndicator } from "react-native";

import { Box } from "@components/Box";
import { Button } from "@components/Button";
import { FormField } from "@components/FormField";
import { Header } from "@components/Header";
import { KeyboardScreen } from "@components/KeyboardScreen";
import { ScreenBackground } from "@components/ScreenBackground";
import { Text } from "@components/Text";
import { useDefaultMonthlyBudget } from "@hooks/useDefaultMonthlyBudget";
import type { TAppStackNavigationProp } from "@routes/types";
import { theme } from "@theme/theme";

export function DefaultMonthlyBudget() {
	const navigation = useNavigation<TAppStackNavigationProp>();
	const {
		budgetDisplay,
		isLoading,
		isSubmitting,
		errorMessage,
		canSubmit,
		setBudget,
		submit,
	} = useDefaultMonthlyBudget({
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
				testID="default-monthly-budget-keyboard-screen"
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
						Orçamento mensal padrão
					</Text>
					<Text
						color="textSecondary"
						fontWeight="regular"
						marginTop="s8"
						preset="body_14/20"
					>
						Valor sugerido ao definir o limite de cada mês.
					</Text>

					{isLoading ? (
						<Box alignItems="center" marginTop="s40">
							<ActivityIndicator color={theme.colors.primary} />
						</Box>
					) : (
						<Box marginTop="s32">
							<FormField
								keyboardType="number-pad"
								label="ORÇAMENTO PADRÃO (R$)"
								onChangeText={setBudget}
								placeholder="R$ 0,00"
								value={budgetDisplay}
							/>
						</Box>
					)}

					{errorMessage ? (
						<Text
							color="error"
							fontWeight="medium"
							marginTop="s16"
							preset="body_12/14"
						>
							{errorMessage}
						</Text>
					) : null}
				</Box>
			</KeyboardScreen>
		</ScreenBackground>
	);
}
