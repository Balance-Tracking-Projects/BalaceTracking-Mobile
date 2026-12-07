import { memo, useMemo, useState } from "react";
import { Modal, Pressable, TextInput } from "react-native";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Text } from "@components/Text";
import { theme } from "@theme/theme";
import {
	currencyDigitsToNumber,
	extractCurrencyDigits,
	formatCurrencyFromDigits,
} from "@utils/currencyInput";

import { financesModalStyles } from "./modalStyles";

type EditFinancialModalProps = {
	field: "balance" | "salary";
	initialAmount: number;
	estimatedBalance: number;
	isSaving: boolean;
	formatCurrency: (value?: number) => string;
	onClose: () => void;
	onSave: (field: "balance" | "salary", nextValue: number) => Promise<boolean>;
};

export const EditFinancialModal = memo(function EditFinancialModal({
	field,
	initialAmount,
	estimatedBalance,
	isSaving,
	formatCurrency,
	onClose,
	onSave,
}: EditFinancialModalProps) {
	const [draftDigits, setDraftDigits] = useState(() =>
		String(Math.round(initialAmount * 100)),
	);

	const draftDisplay = useMemo(
		() => (draftDigits ? formatCurrencyFromDigits(draftDigits) : ""),
		[draftDigits],
	);

	const handleApplyEstimatedBalance = () => {
		if (field !== "balance" || estimatedBalance <= 0) {
			return;
		}
		setDraftDigits(String(Math.round(estimatedBalance * 100)));
	};

	const handleSave = () => {
		const nextValue = currencyDigitsToNumber(draftDigits);
		void onSave(field, nextValue);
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
						{field === "salary" ? "Salário líquido" : "Saldo disponível"}
					</Text>
					<TextInput
						autoFocus
						keyboardType="number-pad"
						onChangeText={(value) => setDraftDigits(extractCurrencyDigits(value))}
						placeholder="R$ 0,00"
						placeholderTextColor={theme.colors.textSecondary}
						style={financesModalStyles.input}
						value={draftDisplay}
					/>
					{field === "balance" && estimatedBalance > 0 ? (
						<TouchableOpacityBox
							accessibilityRole="button"
							alignItems="center"
							backgroundColor="surfaceMuted"
							borderRadius="s14"
							flexDirection="row"
							justifyContent="space-between"
							onPress={handleApplyEstimatedBalance}
							paddingHorizontal="s14"
							paddingVertical="s10"
							style={{
								borderColor: theme.colors.border,
								borderWidth: 1,
							}}
						>
							<Text color="primary" fontWeight="semibold" preset="body_12/14">
								Definir valor estimado
							</Text>
							<Text
								color="textSecondary"
								fontWeight="medium"
								preset="body_12/14"
							>
								{formatCurrency(estimatedBalance)}
							</Text>
						</TouchableOpacityBox>
					) : null}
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
							disabled={isSaving}
							flex={1}
							onPress={handleSave}
							paddingVertical="s14"
							style={{ opacity: isSaving ? 0.6 : 1 }}
						>
							<Text color="white" fontWeight="semibold" preset="body_14/20">
								{isSaving ? "Salvando..." : "Salvar"}
							</Text>
						</TouchableOpacityBox>
					</Box>
				</Pressable>
			</Pressable>
		</Modal>
	);
});
