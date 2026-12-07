import DateTimePicker, {
	type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { memo, useCallback, useMemo, useState } from "react";
import {
	Alert,
	Keyboard,
	Modal,
	Platform,
	Pressable,
	ScrollView,
	TextInput,
} from "react-native";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Icon } from "@components/Icon";
import { Text } from "@components/Text";
import type { CreateGoalInput, UpdateGoalInput } from "@domain/finances";
import { theme } from "@theme/theme";
import {
	currencyDigitsToNumber,
	extractCurrencyDigits,
	formatCurrencyFromDigits,
} from "@utils/currencyInput";

import { financesModalStyles } from "./modalStyles";

export type GoalFormTarget = {
	mode: "create" | "edit";
	id?: string;
	title: string;
	targetDigits: string;
	savedDigits: string;
	targetDate: string;
};

const ICON_STROKE = 2;

function parseIsoDateToLocalDate(iso?: string): Date {
	if (iso) {
		const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
		if (match) {
			return new Date(
				Number(match[1]),
				Number(match[2]) - 1,
				Number(match[3]),
				12,
				0,
				0,
			);
		}
	}
	return new Date();
}

function dateToIsoDate(date: Date): string {
	const y = date.getFullYear();
	const m = String(date.getMonth() + 1).padStart(2, "0");
	const d = String(date.getDate()).padStart(2, "0");
	return `${y}-${m}-${d}`;
}

type GoalFormModalProps = {
	initialForm: GoalFormTarget;
	isSaving: boolean;
	formatGoalDate: (iso: string) => string;
	onClose: () => void;
	onCreateGoal: (input: CreateGoalInput) => Promise<void>;
	onUpdateGoal: (id: string, input: UpdateGoalInput) => Promise<void>;
};

export const GoalFormModal = memo(function GoalFormModal({
	initialForm,
	isSaving,
	formatGoalDate,
	onClose,
	onCreateGoal,
	onUpdateGoal,
}: GoalFormModalProps) {
	const [title, setTitle] = useState(initialForm.title);
	const [targetDigits, setTargetDigits] = useState(initialForm.targetDigits);
	const [savedDigits, setSavedDigits] = useState(initialForm.savedDigits);
	const [targetDate, setTargetDate] = useState(initialForm.targetDate);
	const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

	const targetDisplay = useMemo(
		() => (targetDigits ? formatCurrencyFromDigits(targetDigits) : ""),
		[targetDigits],
	);
	const savedDisplay = useMemo(
		() => (savedDigits ? formatCurrencyFromDigits(savedDigits) : ""),
		[savedDigits],
	);
	const dateValue = useMemo(
		() => parseIsoDateToLocalDate(targetDate),
		[targetDate],
	);

	const handleAndroidDateChange = useCallback(
		(event: DateTimePickerEvent, date?: Date) => {
			setIsDatePickerOpen(false);
			if (event.type === "dismissed" || !date) {
				return;
			}
			setTargetDate(dateToIsoDate(date));
		},
		[],
	);

	const handleIosDateChange = useCallback(
		(_event: DateTimePickerEvent, date?: Date) => {
			if (!date) {
				return;
			}
			setTargetDate(dateToIsoDate(date));
		},
		[],
	);

	const handleSubmit = useCallback(async () => {
		const trimmedTitle = title.trim();
		const targetAmount = currencyDigitsToNumber(targetDigits);
		const savedAmount = currencyDigitsToNumber(savedDigits);

		if (!trimmedTitle) {
			Alert.alert("Meta", "Informe o título.");
			return;
		}
		if (targetAmount < 0.01) {
			Alert.alert("Meta", "Informe um valor alvo válido.");
			return;
		}
		if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
			Alert.alert("Meta", "Selecione uma data alvo válida.");
			return;
		}

		try {
			if (initialForm.mode === "create") {
				await onCreateGoal({
					title: trimmedTitle,
					targetAmount,
					savedAmount: savedAmount > 0 ? savedAmount : undefined,
					targetDate,
				});
			} else if (initialForm.id) {
				await onUpdateGoal(initialForm.id, {
					title: trimmedTitle,
					targetAmount,
					savedAmount,
					targetDate,
				});
			}
			setIsDatePickerOpen(false);
			onClose();
		} catch {
			/* erro já no hook */
		}
	}, [
		initialForm.id,
		initialForm.mode,
		onClose,
		onCreateGoal,
		onUpdateGoal,
		savedDigits,
		targetDate,
		targetDigits,
		title,
	]);

	return (
		<>
			<Modal
				animationType="fade"
				onRequestClose={onClose}
				transparent
				visible
			>
				<Pressable onPress={onClose} style={financesModalStyles.overlay}>
					<Pressable
						onPress={() => undefined}
						style={[financesModalStyles.sheet, { maxHeight: "88%" }]}
					>
						<ScrollView
							keyboardShouldPersistTaps="handled"
							showsVerticalScrollIndicator={false}
						>
							<Box gap="s12">
								<Text
									color="textPrimary"
									fontWeight="bold"
									preset="headline_20/25"
								>
									{initialForm.mode === "edit" ? "Editar meta" : "Nova meta"}
								</Text>
								<Text
									color="textSecondary"
									fontWeight="medium"
									preset="body_12/14"
								>
									Título
								</Text>
								<TextInput
									onChangeText={setTitle}
									placeholder="Ex.: Reserva de emergência"
									placeholderTextColor={theme.colors.textSecondary}
									style={financesModalStyles.input}
									value={title}
								/>
								<Text
									color="textSecondary"
									fontWeight="medium"
									preset="body_12/14"
								>
									Valor alvo
								</Text>
								<TextInput
									keyboardType="number-pad"
									onChangeText={(text) =>
										setTargetDigits(extractCurrencyDigits(text))
									}
									placeholder="R$ 0,00"
									placeholderTextColor={theme.colors.textSecondary}
									style={financesModalStyles.input}
									value={targetDisplay}
								/>
								<Text
									color="textSecondary"
									fontWeight="medium"
									preset="body_12/14"
								>
									Já guardado (opcional)
								</Text>
								<TextInput
									keyboardType="number-pad"
									onChangeText={(text) =>
										setSavedDigits(extractCurrencyDigits(text))
									}
									placeholder="R$ 0,00"
									placeholderTextColor={theme.colors.textSecondary}
									style={financesModalStyles.input}
									value={savedDisplay}
								/>
								<Text
									color="textSecondary"
									fontWeight="medium"
									preset="body_12/14"
								>
									Data alvo
								</Text>
								<TouchableOpacityBox
									accessibilityLabel="Selecionar data alvo"
									accessibilityRole="button"
									alignItems="center"
									flexDirection="row"
									justifyContent="space-between"
									onPress={() => {
										Keyboard.dismiss();
										setIsDatePickerOpen((current) =>
											Platform.OS === "ios" ? !current : true,
										);
									}}
									style={financesModalStyles.input}
								>
									<Text
										color="textPrimary"
										fontWeight="semibold"
										preset="body_14/20"
									>
										{targetDate
											? formatGoalDate(targetDate)
											: "Selecionar data"}
									</Text>
									<Icon
										color="textSecondary"
										icon="Calendar"
										size={18}
										strokeWidth={ICON_STROKE}
									/>
								</TouchableOpacityBox>
								{Platform.OS === "ios" && isDatePickerOpen ? (
									<DateTimePicker
										display="inline"
										locale="pt-BR"
										mode="date"
										onChange={handleIosDateChange}
										themeVariant="light"
										value={dateValue}
									/>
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
										onPress={() => {
											void handleSubmit();
										}}
										paddingVertical="s14"
										style={{ opacity: isSaving ? 0.6 : 1 }}
									>
										<Text
											color="white"
											fontWeight="semibold"
											preset="body_14/20"
										>
											{isSaving ? "Salvando..." : "Salvar"}
										</Text>
									</TouchableOpacityBox>
								</Box>
							</Box>
						</ScrollView>
					</Pressable>
				</Pressable>
			</Modal>

			{Platform.OS === "android" && isDatePickerOpen ? (
				<DateTimePicker
					display="calendar"
					mode="date"
					onChange={handleAndroidDateChange}
					value={dateValue}
				/>
			) : null}
		</>
	);
});
