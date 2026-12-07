import { memo, useCallback, useMemo, useState } from "react";
import { Alert, Modal, Pressable, TextInput } from "react-native";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Text } from "@components/Text";
import type { CustomerGoal, UpdateGoalInput } from "@domain/finances";
import { theme } from "@theme/theme";
import {
	currencyDigitsToNumber,
	extractCurrencyDigits,
	formatCurrencyFromDigits,
} from "@utils/currencyInput";

import { financesModalStyles } from "./modalStyles";

type SavedAmountModalProps = {
	goal: CustomerGoal;
	isSaving: boolean;
	onClose: () => void;
	onUpdateGoal: (id: string, input: UpdateGoalInput) => Promise<void>;
};

export const SavedAmountModal = memo(function SavedAmountModal({
	goal,
	isSaving,
	onClose,
	onUpdateGoal,
}: SavedAmountModalProps) {
	const [savedDigits, setSavedDigits] = useState(() =>
		String(Math.round(goal.savedAmount * 100)),
	);

	const savedDisplay = useMemo(
		() => (savedDigits ? formatCurrencyFromDigits(savedDigits) : ""),
		[savedDigits],
	);

	const handleSubmit = useCallback(async () => {
		const next = currencyDigitsToNumber(savedDigits);
		if (next < 0) {
			Alert.alert("Valor inválido", "Informe um valor válido.");
			return;
		}
		try {
			await onUpdateGoal(goal.id, { savedAmount: next });
			onClose();
		} catch {
			/* erro já no hook */
		}
	}, [goal.id, onClose, onUpdateGoal, savedDigits]);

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
						Valor guardado
					</Text>
					<Text color="textSecondary" fontWeight="regular" preset="body_12/14">
						{goal.title}
					</Text>
					<TextInput
						autoFocus
						keyboardType="number-pad"
						onChangeText={(text) => setSavedDigits(extractCurrencyDigits(text))}
						placeholder="R$ 0,00"
						placeholderTextColor={theme.colors.textSecondary}
						style={financesModalStyles.input}
						value={savedDisplay}
					/>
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
							onPress={() => {
								void handleSubmit();
							}}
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
