import { memo, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Modal, Pressable, TextInput } from "react-native";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Text } from "@components/Text";
import type { PreviousMonthBalance } from "@domain/finances";
import { theme } from "@theme/theme";
import {
	currencyDigitsToNumber,
	extractCurrencyDigits,
	formatCurrencyFromDigits,
} from "@utils/currencyInput";

import { financesModalStyles } from "./modalStyles";

type MonthClosingModalProps = {
	isLoading: boolean;
	isSaving: boolean;
	data: PreviousMonthBalance | null;
	fallbackBalance: number;
	errorMessage: string | null;
	formatCurrency: (value?: number) => string;
	formatReferenceMonth: (referenceMonth: string) => string;
	onRetry: () => void;
	onClose: () => void;
	onConfirm: (nextValue: number) => Promise<boolean>;
};

export const MonthClosingModal = memo(function MonthClosingModal({
	isLoading,
	isSaving,
	data,
	fallbackBalance,
	errorMessage,
	formatCurrency,
	formatReferenceMonth,
	onRetry,
	onClose,
	onConfirm,
}: MonthClosingModalProps) {
	const [digits, setDigits] = useState("");

	useEffect(() => {
		if (isLoading) {
			return;
		}
		if (data) {
			setDigits(String(Math.max(0, Math.round(data.closingBalance * 100))));
		} else {
			setDigits(String(Math.max(0, Math.round(fallbackBalance * 100))));
		}
	}, [data, fallbackBalance, isLoading]);

	const draftDisplay = useMemo(
		() => (digits ? formatCurrencyFromDigits(digits) : ""),
		[digits],
	);

	const handleConfirm = () => {
		const nextValue = currencyDigitsToNumber(digits);
		void onConfirm(nextValue);
	};

	return (
		<Modal
			animationType="fade"
			onRequestClose={onClose}
			transparent
			visible
		>
			<Pressable onPress={onClose} style={financesModalStyles.overlay}>
				<Pressable onPress={() => undefined} style={financesModalStyles.sheet}>
					<Text color="textPrimary" fontWeight="bold" preset="headline_20/25">
						Fechamento de mês
					</Text>
					<Text
						color="textSecondary"
						fontWeight="regular"
						preset="body_12/14"
					>
						{data?.referenceMonth
							? `Resumo de ${formatReferenceMonth(data.referenceMonth)}`
							: "Confira e atualize seu saldo para o novo mês"}
					</Text>

					{isLoading ? (
						<Box alignItems="center" gap="s12" paddingVertical="s24">
							<ActivityIndicator color={theme.colors.primary} />
							<Text
								color="textSecondary"
								fontWeight="regular"
								preset="body_12/14"
							>
								Calculando saldo do mês anterior...
							</Text>
						</Box>
					) : (
						<>
							{data ? (
								<Box
									backgroundColor="surfaceMuted"
									borderRadius="s16"
									gap="s6"
									padding="s12"
								>
									<Box
										alignItems="center"
										flexDirection="row"
										justifyContent="space-between"
									>
										<Text
											color="textSecondary"
											fontWeight="regular"
											preset="body_12/14"
										>
											Saldo anterior
										</Text>
										<Text
											color="textPrimary"
											fontWeight="medium"
											preset="body_12/14"
										>
											{formatCurrency(data.currentBalance)}
										</Text>
									</Box>

									{data.salary > 0 ? (
										<Box
											alignItems="center"
											flexDirection="row"
											justifyContent="space-between"
										>
											<Text
												color="textSecondary"
												fontWeight="regular"
												preset="body_12/14"
											>
												Salário
											</Text>
											<Text
												color="success"
												fontWeight="medium"
												preset="body_12/14"
											>
												+{formatCurrency(data.salary)}
											</Text>
										</Box>
									) : null}

									{data.totalIncome > 0 ? (
										<Box
											alignItems="center"
											flexDirection="row"
											justifyContent="space-between"
										>
											<Text
												color="textSecondary"
												fontWeight="regular"
												preset="body_12/14"
											>
												Outras entradas
											</Text>
											<Text
												color="success"
												fontWeight="medium"
												preset="body_12/14"
											>
												+{formatCurrency(data.totalIncome)}
											</Text>
										</Box>
									) : null}

									{data.totalExpense > 0 ? (
										<Box
											alignItems="center"
											flexDirection="row"
											justifyContent="space-between"
										>
											<Text
												color="textSecondary"
												fontWeight="regular"
												preset="body_12/14"
											>
												Despesas
											</Text>
											<Text
												color="error"
												fontWeight="medium"
												preset="body_12/14"
											>
												−{formatCurrency(data.totalExpense)}
											</Text>
										</Box>
									) : null}

									<Box
										style={{
											backgroundColor: theme.colors.border,
											height: 1,
											marginVertical: theme.spacing.s2,
										}}
									/>

									<Box
										alignItems="center"
										flexDirection="row"
										justifyContent="space-between"
									>
										<Text
											color="textPrimary"
											fontWeight="semibold"
											preset="body_12/14"
										>
											Saldo calculado
										</Text>
										<Text
											color={data.closingBalance < 0 ? "error" : "textPrimary"}
											fontWeight="bold"
											preset="body_14/20"
										>
											{formatCurrency(data.closingBalance)}
										</Text>
									</Box>
								</Box>
							) : null}

							{errorMessage ? (
								<Box gap="s8">
									<Text
										color="error"
										fontWeight="medium"
										preset="body_12/14"
									>
										{errorMessage}
									</Text>
									{!data ? (
										<TouchableOpacityBox
											accessibilityRole="button"
											alignSelf="flex-start"
											onPress={onRetry}
										>
											<Text
												color="primary"
												fontWeight="semibold"
												preset="body_12/14"
											>
												Tentar novamente
											</Text>
										</TouchableOpacityBox>
									) : null}
								</Box>
							) : null}

							<Text
								color="textSecondary"
								fontWeight="medium"
								preset="body_12/14"
							>
								Novo saldo disponível
							</Text>
							<TextInput
								keyboardType="number-pad"
								onChangeText={(value) => setDigits(extractCurrencyDigits(value))}
								placeholder="R$ 0,00"
								placeholderTextColor={theme.colors.textSecondary}
								style={financesModalStyles.input}
								value={draftDisplay}
							/>
							{data && data.closingBalance < 0 ? (
								<Text color="error" fontWeight="regular" preset="body_12/14">
									O saldo calculado ficou negativo (
									{formatCurrency(data.closingBalance)}). Informe o valor
									desejado para o novo saldo.
								</Text>
							) : null}
						</>
					)}

					<Box flexDirection="row" gap="s12" marginTop="s16">
						<TouchableOpacityBox
							accessibilityRole="button"
							alignItems="center"
							backgroundColor="surfaceMuted"
							borderRadius="s16"
							flex={1}
							onPress={onClose}
							paddingVertical="s14"
						>
							<Text
								color="textPrimary"
								fontWeight="semibold"
								preset="body_14/20"
							>
								Cancelar
							</Text>
						</TouchableOpacityBox>
						<TouchableOpacityBox
							accessibilityRole="button"
							alignItems="center"
							backgroundColor="success"
							borderRadius="s16"
							disabled={isSaving || isLoading}
							flex={1}
							onPress={handleConfirm}
							paddingVertical="s14"
							style={{
								opacity: isSaving || isLoading ? 0.6 : 1,
							}}
						>
							<Text color="white" fontWeight="semibold" preset="body_14/20">
								{isSaving ? "Salvando..." : "Confirmar"}
							</Text>
						</TouchableOpacityBox>
					</Box>
				</Pressable>
			</Pressable>
		</Modal>
	);
});
