import { useNavigation, useRoute } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Button } from "@components/Button";
import { FormField } from "@components/FormField";
import { Icon } from "@components/Icon";
import { KeyboardScreen } from "@components/KeyboardScreen";
import { ScreenBackground } from "@components/ScreenBackground";
import { Text } from "@components/Text";
import { useConfirmTransaction } from "@hooks/useConfirmTransaction";
import type { AppRouteProp, TAppStackNavigationProp } from "@routes/types";
import { theme } from "@theme/theme";

const HEADER_ACTION_SIZE = theme.spacing.s40;
const ICON_STROKE_WIDTH = 2;
const MONTH_LABELS = [
	"Jan",
	"Fev",
	"Mar",
	"Abr",
	"Mai",
	"Jun",
	"Jul",
	"Ago",
	"Set",
	"Out",
	"Nov",
	"Dez",
] as const;

export function ConfirmTransaction() {
	const navigation = useNavigation<TAppStackNavigationProp>();
	const route = useRoute<AppRouteProp<"confirmTransaction">>();
	const insets = useSafeAreaInsets();
	const { entry, month, year } = route.params;

	const {
		amountDisplay,
		isSubmitting,
		errorMessage,
		canSubmit,
		setAmount,
		submit,
		title,
		category,
		selectedMonth,
		selectedYear,
		setSelectedPeriod,
	} = useConfirmTransaction({
		entry,
		month,
		year,
		onSuccess: () => {
			navigation.goBack();
		},
	});

	return (
		<ScreenBackground variant="light">
			<Box
				alignItems="center"
				flexDirection="row"
				paddingBottom="s8"
				paddingHorizontal="s16"
				style={{ paddingTop: Math.max(insets.top, theme.spacing.s8) }}
			>
				<TouchableOpacityBox
					accessibilityLabel="Voltar"
					accessibilityRole="button"
					alignItems="center"
					disabled={isSubmitting}
					height={HEADER_ACTION_SIZE}
					justifyContent="center"
					onPress={() => navigation.goBack()}
					width={HEADER_ACTION_SIZE}
				>
					<Icon
						color="textSecondary"
						icon="ChevronLeft"
						size={theme.spacing.s24}
						strokeWidth={ICON_STROKE_WIDTH}
					/>
				</TouchableOpacityBox>
				<Text
					color="textPrimary"
					fontWeight="bold"
					preset="headline_20/25"
					style={{ flex: 1, paddingHorizontal: theme.spacing.s8 }}
				>
					Confirmar transação
				</Text>
				<TouchableOpacityBox
					accessibilityLabel="Editar conta"
					accessibilityRole="button"
					alignItems="center"
					backgroundColor="surfaceMuted"
					borderRadius="s50"
					disabled={isSubmitting || !entry.recurringTransactionId}
					height={HEADER_ACTION_SIZE}
					justifyContent="center"
					onPress={() => {
						const recurringId = entry.recurringTransactionId?.trim();
						if (!recurringId) {
							return;
						}
						navigation.navigate("editConta", { id: recurringId });
					}}
					style={{
						opacity: entry.recurringTransactionId ? 1 : 0.4,
					}}
					width={HEADER_ACTION_SIZE}
				>
					<Icon
						color="textSecondary"
						icon="SquarePen"
						size={theme.spacing.s20}
						strokeWidth={ICON_STROKE_WIDTH}
					/>
				</TouchableOpacityBox>
			</Box>

			<KeyboardScreen
				testID="confirm-transaction-keyboard-screen"
				footer={
					<Box paddingHorizontal="s20" paddingTop="s16">
						<Button
							disabled={!canSubmit}
							onPress={() => {
								void submit();
							}}
							title={isSubmitting ? "Confirmando..." : "Confirmar"}
						/>
					</Box>
				}
			>
				<Box gap="s20" paddingBottom="s32" paddingHorizontal="s20" paddingTop="s8">
					<Box
						backgroundColor="surface"
						borderRadius="s20"
						gap="s8"
						padding="s16"
						style={{
							borderColor: theme.colors.border,
							borderWidth: 1,
						}}
					>
						<Text color="textPrimary" fontWeight="bold" preset="headline_20/25">
							{title}
						</Text>
						<Text color="textSecondary" fontWeight="regular" preset="body_14/20">
							{category}
						</Text>
						<Box
							alignSelf="flex-start"
							backgroundColor="surfaceMuted"
							borderRadius="s50"
							marginTop="s4"
							paddingHorizontal="s12"
							paddingVertical="s6"
						>
							<Text color="textSecondary" fontWeight="medium" preset="body_12/14">
								Pendente
							</Text>
						</Box>
					</Box>

					<FormField
						icon="CircleDollarSign"
						keyboardType="number-pad"
						label="Valor"
						onChangeText={setAmount}
						placeholder="R$ 0,00"
						value={amountDisplay}
					/>

					<Box gap="s12">
						<Text
							color="textSecondary"
							fontWeight="semibold"
							preset="body_12/14"
						>
							MÊS
						</Text>
						<Box
							alignItems="center"
							flexDirection="row"
							justifyContent="center"
							gap="s16"
						>
							<TouchableOpacityBox
								accessibilityLabel="Ano anterior"
								accessibilityRole="button"
								alignItems="center"
								backgroundColor="surfaceMuted"
								borderRadius="s50"
								height={theme.spacing.s40}
								justifyContent="center"
								onPress={() =>
									setSelectedPeriod(selectedMonth, selectedYear - 1)
								}
								width={theme.spacing.s40}
							>
								<Icon
									color="textPrimary"
									icon="ChevronLeft"
									size={20}
									strokeWidth={ICON_STROKE_WIDTH}
								/>
							</TouchableOpacityBox>
							<Text color="textPrimary" fontWeight="bold" preset="headline_20/25">
								{selectedYear}
							</Text>
							<TouchableOpacityBox
								accessibilityLabel="Próximo ano"
								accessibilityRole="button"
								alignItems="center"
								backgroundColor="surfaceMuted"
								borderRadius="s50"
								height={theme.spacing.s40}
								justifyContent="center"
								onPress={() =>
									setSelectedPeriod(selectedMonth, selectedYear + 1)
								}
								width={theme.spacing.s40}
							>
								<Icon
									color="textPrimary"
									icon="ChevronRight"
									size={20}
									strokeWidth={ICON_STROKE_WIDTH}
								/>
							</TouchableOpacityBox>
						</Box>
						<Box flexDirection="row" flexWrap="wrap" gap="s8" justifyContent="center">
							{MONTH_LABELS.map((label, index) => {
								const monthNumber = index + 1;
								const selected = monthNumber === selectedMonth;
								return (
									<TouchableOpacityBox
										key={label}
										accessibilityRole="button"
										alignItems="center"
										backgroundColor={selected ? "midnight" : "surfaceMuted"}
										borderRadius="s50"
										onPress={() =>
											setSelectedPeriod(monthNumber, selectedYear)
										}
										paddingHorizontal="s14"
										paddingVertical="s10"
									>
										<Text
											color={selected ? "white" : "textSecondary"}
											fontWeight="semibold"
											preset="body_12/14"
										>
											{label}
										</Text>
									</TouchableOpacityBox>
								);
							})}
						</Box>
					</Box>

					{errorMessage ? (
						<Text color="error" fontWeight="medium" preset="body_12/14">
							{errorMessage}
						</Text>
					) : null}
				</Box>
			</KeyboardScreen>
		</ScreenBackground>
	);
}
