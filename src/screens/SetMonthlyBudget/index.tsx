import { useNavigation, useRoute } from "@react-navigation/native";
import { ActivityIndicator } from "react-native";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Button } from "@components/Button";
import { FormField } from "@components/FormField";
import { Header } from "@components/Header";
import { KeyboardScreen } from "@components/KeyboardScreen";
import { ScreenBackground } from "@components/ScreenBackground";
import { Text } from "@components/Text";
import { useSetMonthlyBudget } from "@hooks/useSetMonthlyBudget";
import type { AppRouteProp, TAppStackNavigationProp } from "@routes/types";
import { theme } from "@theme/theme";

export function SetMonthlyBudget() {
	const navigation = useNavigation<TAppStackNavigationProp>();
	const route = useRoute<AppRouteProp<"setMonthlyBudget">>();
	const { month, year, budget } = route.params;
	const {
		budgetDisplay,
		suggestedDisplay,
		isLoadingSuggestion,
		isSubmitting,
		errorMessage,
		canSubmit,
		setBudget,
		applySuggestedBudget,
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

					{isLoadingSuggestion ? (
						<Box
							alignItems="center"
							alignSelf="flex-start"
							backgroundColor="surfaceMuted"
							borderRadius="s50"
							flexDirection="row"
							gap="s8"
							marginTop="s16"
							paddingHorizontal="s14"
							paddingVertical="s10"
						>
							<ActivityIndicator color={theme.colors.primary} size="small" />
							<Text color="primary" fontWeight="semibold" preset="body_12/14">
								Carregando sugestão…
							</Text>
						</Box>
					) : suggestedDisplay ? (
						<TouchableOpacityBox
							accessibilityRole="button"
							alignSelf="flex-start"
							backgroundColor="surfaceMuted"
							borderRadius="s50"
							marginTop="s16"
							onPress={applySuggestedBudget}
							paddingHorizontal="s14"
							paddingVertical="s10"
						>
							<Text color="primary" fontWeight="semibold" preset="body_12/14">
								Usar padrão: {suggestedDisplay}
							</Text>
						</TouchableOpacityBox>
					) : null}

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
