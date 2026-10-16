import { useEffect, useState, type ReactNode } from "react";
import { Modal, Pressable, StyleSheet, TextInput } from "react-native";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Icon } from "@components/Icon";
import { Text } from "@components/Text";
import type { MonthlyCostItem, UpdateTransactionInput } from "@domain/chat";
import { theme } from "@theme/theme";
import {
	currencyDigitsToNumber,
	extractCurrencyDigits,
	formatCurrencyFromDigits,
} from "@utils/currencyInput";

const HANDLE_WIDTH = theme.spacing.s40;
const HANDLE_HEIGHT = theme.spacing.s4;
const FIELD_MIN_HEIGHT = theme.spacing.s56;
const CHIP_DOT_SIZE = theme.spacing.s8;
const CALENDAR_ICON_SIZE = theme.spacing.s18;
const ICON_STROKE_WIDTH = 2;

type EntrySummaryModalProps = {
	entry: MonthlyCostItem | null;
	categoryColor: string;
	onClose: () => void;
	onSave: (input: UpdateTransactionInput) => Promise<void>;
};

function formatEntryDate(value?: string): string {
	if (!value) {
		return "—";
	}

	const date = new Date(value);
	if (Number.isNaN(date.getTime())) {
		return "—";
	}

	return new Intl.DateTimeFormat("pt-BR", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
	}).format(date);
}

type SummaryFieldProps = {
	label: string;
	value: string;
	onChangeText?: (value: string) => void;
	editable?: boolean;
	trailing?: ReactNode;
};

function SummaryField({
	label,
	value,
	onChangeText,
	editable = false,
	trailing,
}: SummaryFieldProps) {
	return (
		<Box gap="s8">
			<Text color="textSecondary" fontWeight="semibold" preset="body_12/14">
				{label}
			</Text>
			<Box
				alignItems="center"
				backgroundColor="surface"
				borderRadius="s16"
				flexDirection="row"
				justifyContent="space-between"
				minHeight={FIELD_MIN_HEIGHT}
				paddingHorizontal="s16"
				paddingVertical="s14"
				style={{
					borderColor: theme.colors.border,
					borderWidth: 1,
				}}
			>
				{editable ? (
					<TextInput
						onChangeText={onChangeText}
						placeholderTextColor={theme.colors.neutral__06}
						style={styles.fieldInput}
						value={value}
					/>
				) : (
					<Text
						color="textPrimary"
						fontWeight="medium"
						preset="body_14/20"
						style={{ flex: 1, paddingRight: theme.spacing.s8 }}
					>
						{value}
					</Text>
				)}
				{trailing}
			</Box>
		</Box>
	);
}

export function EntrySummaryModal({
	entry,
	categoryColor,
	onClose,
	onSave,
}: EntrySummaryModalProps) {
	const insets = useSafeAreaInsets();
	const visible = Boolean(entry);
	const category = entry?.tags[0]?.trim() || "Outros";
	const [title, setTitle] = useState("");
	const [priceDigits, setPriceDigits] = useState("");
	const [description, setDescription] = useState("");
	const [isSaving, setIsSaving] = useState(false);
	const [errorMessage, setErrorMessage] = useState("");

	useEffect(() => {
		if (!entry) {
			return;
		}

		setTitle(entry.title);
		setPriceDigits(String(Math.round(entry.price * 100)));
		setDescription(entry.description ?? "");
		setErrorMessage("");
	}, [entry]);

	const closeModal = async () => {
		if (!entry || isSaving) {
			return;
		}

		const nextPrice = currencyDigitsToNumber(priceDigits);
		const nextTitle = title.trim();
		const nextDescription = description.trim();
		const changed =
			nextTitle !== entry.title ||
			nextPrice !== entry.price ||
			nextDescription !== (entry.description ?? "").trim();

		if (!changed || !entry.id) {
			onClose();
			return;
		}

		if (!nextTitle || nextPrice <= 0) {
			setErrorMessage("Informe título e valor para salvar.");
			return;
		}

		setIsSaving(true);
		setErrorMessage("");

		try {
			await onSave({
				id: entry.id,
				title: nextTitle,
				description: nextDescription,
				price: nextPrice,
				spentDate: entry.spentDate,
				tags: entry.tags,
			});
			onClose();
		} catch (error) {
			setErrorMessage(
				error instanceof Error
					? error.message
					: "Não foi possível atualizar o lançamento.",
			);
		} finally {
			setIsSaving(false);
		}
	};

	return (
		<Modal
			animationType="slide"
			onRequestClose={() => {
				void closeModal();
			}}
			statusBarTranslucent
			transparent
			visible={visible}
		>
			<Box flex={1} justifyContent="flex-end">
				<Pressable
					onPress={() => {
						void closeModal();
					}}
					style={StyleSheet.absoluteFill}
				>
					<BlurView
						intensity={28}
						style={StyleSheet.absoluteFill}
						tint="dark"
					/>
					<Box
						pointerEvents="none"
						style={[
							StyleSheet.absoluteFill,
							{ backgroundColor: "rgba(9, 34, 56, 0.28)" },
						]}
					/>
				</Pressable>

				<Box
					backgroundColor="surface"
					borderTopLeftRadius="s28"
					borderTopRightRadius="s28"
					gap="s20"
					paddingHorizontal="s20"
					paddingTop="s12"
					style={{ paddingBottom: Math.max(insets.bottom, theme.spacing.s24) }}
				>
					<Box alignItems="center" marginBottom="s4">
						<Box
							backgroundColor="border"
							borderRadius="s50"
							height={HANDLE_HEIGHT}
							width={HANDLE_WIDTH}
						/>
					</Box>

					<Box
						alignItems="center"
						flexDirection="row"
						justifyContent="space-between"
					>
						<Text color="textPrimary" fontWeight="bold" preset="headline_20/25">
							Resumo do lançamento
						</Text>
						<TouchableOpacityBox
							accessibilityLabel="Fechar"
							accessibilityRole="button"
							alignItems="center"
							height={theme.spacing.s40}
							justifyContent="center"
							onPress={() => {
								void closeModal();
							}}
							width={theme.spacing.s40}
						>
							<Icon
								color="textSecondary"
								icon="X"
								size={theme.spacing.s20}
								strokeWidth={ICON_STROKE_WIDTH}
							/>
						</TouchableOpacityBox>
					</Box>

					{entry ? (
						<Box gap="s16">
							<SummaryField
								editable
								label="TÍTULO"
								onChangeText={setTitle}
								value={title}
							/>
							<SummaryField
								editable
								label="VALOR (R$)"
								onChangeText={(value) =>
									setPriceDigits(extractCurrencyDigits(value))
								}
								value={
									priceDigits ? formatCurrencyFromDigits(priceDigits) : ""
								}
							/>

							<Box gap="s8">
								<Text
									color="textSecondary"
									fontWeight="semibold"
									preset="body_12/14"
								>
									CATEGORIA
								</Text>
								<Box
									alignItems="center"
									alignSelf="flex-start"
									borderRadius="s50"
									flexDirection="row"
									gap="s8"
									paddingHorizontal="s14"
									paddingVertical="s10"
									style={{ backgroundColor: categoryColor }}
								>
									<Box
										backgroundColor="white"
										borderRadius="s50"
										height={CHIP_DOT_SIZE}
										width={CHIP_DOT_SIZE}
									/>
									<Text color="white" fontWeight="semibold" preset="body_14/20">
										{category}
									</Text>
								</Box>
							</Box>

							<SummaryField
								label="DATA"
								trailing={
									<Icon
										color="neutral__06"
										icon="Calendar"
										size={CALENDAR_ICON_SIZE}
										strokeWidth={ICON_STROKE_WIDTH}
									/>
								}
								value={formatEntryDate(entry.spentDate)}
							/>

							<SummaryField
								editable
								label="DESCRIÇÃO"
								onChangeText={setDescription}
								value={description}
							/>
							{errorMessage ? (
								<Text color="error" fontWeight="medium" preset="body_12/14">
									{errorMessage}
								</Text>
							) : null}
						</Box>
					) : null}
				</Box>
			</Box>
		</Modal>
	);
}

const styles = StyleSheet.create({
	fieldInput: {
		flex: 1,
		color: theme.colors.textPrimary,
		fontFamily: theme.fonts.medium,
		fontSize: 14,
		lineHeight: 20,
		padding: 0,
		paddingRight: theme.spacing.s8,
	},
});
