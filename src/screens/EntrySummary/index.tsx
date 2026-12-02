import DateTimePicker, {
	type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
	Alert,
	Modal,
	Platform,
	ScrollView,
	StyleSheet,
	TextInput,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Icon } from "@components/Icon";
import { KeyboardScreen } from "@components/KeyboardScreen";
import { ScreenBackground } from "@components/ScreenBackground";
import { Text } from "@components/Text";
import type { TransactionType } from "@domain/chat";
import { chatService } from "@services/chat.service";
import type { AppRouteProp, TAppStackNavigationProp } from "@routes/types";
import { tagStore } from "@store/tagStore";
import { theme } from "@theme/theme";
import {
	currencyDigitsToNumber,
	extractCurrencyDigits,
	formatCurrencyFromDigits,
} from "@utils/currencyInput";
import {
	DEFAULT_TAGS,
	getCategoryColor,
	splitCustomTags,
} from "@utils/defaultTags";
import {
	formatApiDate,
	parseApiDateTime,
	toApiLocalDateTime,
} from "@utils/parseApiDateTime";

const FIELD_MIN_HEIGHT = theme.spacing.s56 + theme.spacing.s8;
const CHIP_DOT_SIZE = theme.spacing.s8;
const CALENDAR_ICON_SIZE = theme.spacing.s18;
const ICON_STROKE_WIDTH = 2;
const HEADER_ACTION_SIZE = theme.spacing.s40;

type SummaryFieldProps = {
	label: string;
	value: string;
	onChangeText?: (value: string) => void;
	editable?: boolean;
	keyboardType?: "default" | "decimal-pad" | "number-pad";
	trailing?: ReactNode;
	onPress?: () => void;
	multiline?: boolean;
};

function SummaryField({
	label,
	value,
	onChangeText,
	editable = false,
	keyboardType = "default",
	trailing,
	onPress,
	multiline = false,
}: SummaryFieldProps) {
	const content = (
		<Box
			alignItems={multiline ? "flex-start" : "center"}
			backgroundColor="surface"
			borderRadius="s16"
			flexDirection="row"
			justifyContent="space-between"
			minHeight={FIELD_MIN_HEIGHT}
			paddingHorizontal="s16"
			paddingVertical="s16"
			width="100%"
			style={{
				borderColor: theme.colors.border,
				borderWidth: 1,
			}}
		>
			{editable ? (
				<Box flex={1} justifyContent="center" paddingRight="s8">
					<TextInput
						keyboardType={keyboardType}
						multiline={multiline}
						onChangeText={onChangeText}
						placeholderTextColor={theme.colors.neutral__06}
						style={[styles.fieldInput, multiline ? styles.multilineInput : null]}
						value={value}
					/>
				</Box>
			) : (
				<Text
					color="textPrimary"
					fontWeight="medium"
					preset="body_16/20"
					style={{ flex: 1, paddingRight: theme.spacing.s8 }}
				>
					{value}
				</Text>
			)}
			{trailing}
		</Box>
	);

	return (
		<Box gap="s8">
			<Text color="textSecondary" fontWeight="semibold" preset="body_12/14">
				{label}
			</Text>
			{onPress ? (
				<TouchableOpacityBox accessibilityRole="button" onPress={onPress}>
					{content}
				</TouchableOpacityBox>
			) : (
				content
			)}
		</Box>
	);
}

export function EntrySummary() {
	const navigation = useNavigation<TAppStackNavigationProp>();
	const route = useRoute<AppRouteProp<"entrySummary">>();
	const insets = useSafeAreaInsets();
	const entry = route.params.entry;
	const isPlanned = entry.status === "PLANNED";
	const canEdit = !isPlanned;

	const storeTags = tagStore((state) => state.tags);
	const availableTags = useMemo(() => {
		const custom = splitCustomTags(storeTags);
		const merged = [...DEFAULT_TAGS.map((tag) => tag.name), ...custom];
		return [...new Set(merged.map((tag) => tag.trim()).filter(Boolean))];
	}, [storeTags]);

	const colorScope = useMemo(
		() => [...availableTags, ...(entry.tags ?? [])],
		[availableTags, entry.tags],
	);

	const [title, setTitle] = useState(entry.title);
	const [priceDigits, setPriceDigits] = useState(
		String(Math.round(entry.price * 100)),
	);
	const [description, setDescription] = useState(entry.description ?? "");
	const [selectedTag, setSelectedTag] = useState(
		entry.tags[0]?.trim() || "Outros",
	);
	const [transactionType, setTransactionType] = useState<TransactionType>(
		entry.type === "INCOME" ? "INCOME" : "EXPENSE",
	);
	const [spentDate, setSpentDate] = useState(
		() => parseApiDateTime(entry.spentDate) ?? new Date(),
	);
	const [showDatePicker, setShowDatePicker] = useState(false);
	const [isSaving, setIsSaving] = useState(false);
	const [isDeleting, setIsDeleting] = useState(false);
	const [errorMessage, setErrorMessage] = useState("");
	const [successVisible, setSuccessVisible] = useState(false);

	const categoryColor = getCategoryColor(selectedTag, colorScope);

	useEffect(() => {
		setTitle(entry.title);
		setPriceDigits(String(Math.round(entry.price * 100)));
		setDescription(entry.description ?? "");
		setSelectedTag(entry.tags[0]?.trim() || "Outros");
		setTransactionType(entry.type === "INCOME" ? "INCOME" : "EXPENSE");
		setSpentDate(parseApiDateTime(entry.spentDate) ?? new Date());
		setErrorMessage("");
		setShowDatePicker(false);
		setSuccessVisible(false);
	}, [entry]);

	const handleCancel = () => {
		if (isSaving || isDeleting) {
			return;
		}
		navigation.goBack();
	};

	const handleDelete = () => {
		if (!canEdit || !entry.id || isSaving || isDeleting) {
			return;
		}

		Alert.alert(
			"Excluir lançamento",
			`Remover "${entry.title.trim() || "este lançamento"}"?`,
			[
				{ text: "Cancelar", style: "cancel" },
				{
					text: "Excluir",
					style: "destructive",
					onPress: () => {
						void (async () => {
							setIsDeleting(true);
							setErrorMessage("");
							try {
								await chatService.deleteTransaction(entry.id!);
								navigation.goBack();
							} catch (error) {
								setErrorMessage(
									error instanceof Error
										? error.message
										: "Não foi possível excluir o lançamento.",
								);
							} finally {
								setIsDeleting(false);
							}
						})();
					},
				},
			],
		);
	};

	const handleSave = async () => {
		if (!canEdit || !entry.id || isSaving || isDeleting) {
			return;
		}

		const nextPrice = currencyDigitsToNumber(priceDigits);
		const nextTitle = title.trim();
		const nextDescription = description.trim();

		if (!nextTitle) {
			setErrorMessage("Informe o título para salvar.");
			return;
		}

		if (!Number.isFinite(nextPrice) || nextPrice < 0) {
			setErrorMessage("Informe um valor válido para salvar.");
			return;
		}

		setIsSaving(true);
		setErrorMessage("");

		try {
			await chatService.updateTransaction({
				id: entry.id,
				title: nextTitle,
				description: nextDescription,
				price: nextPrice,
				spentDate: toApiLocalDateTime(spentDate),
				tags: [selectedTag],
				type: transactionType,
			});
			setSuccessVisible(true);
			setTimeout(() => {
				setSuccessVisible(false);
				navigation.goBack();
			}, 900);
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

	const onDateChange = (event: DateTimePickerEvent, date?: Date) => {
		if (Platform.OS === "android") {
			setShowDatePicker(false);
		}

		if (event.type === "dismissed" || !date) {
			return;
		}

		setSpentDate(date);
	};

	return (
		<ScreenBackground variant="light">
			<Box
				alignItems="center"
				flexDirection="row"
				justifyContent="space-between"
				paddingBottom="s8"
				paddingHorizontal="s16"
				style={{ paddingTop: Math.max(insets.top, theme.spacing.s8) }}
			>
				<TouchableOpacityBox
					accessibilityLabel="Voltar"
					accessibilityRole="button"
					alignItems="center"
					disabled={isSaving || isDeleting}
					height={HEADER_ACTION_SIZE}
					justifyContent="center"
					onPress={handleCancel}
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
					Resumo do lançamento
				</Text>

				{canEdit ? (
					<TouchableOpacityBox
						accessibilityLabel="Salvar lançamento"
						accessibilityRole="button"
						alignItems="center"
						backgroundColor="success"
						borderRadius="s50"
						disabled={isSaving || isDeleting}
						height={HEADER_ACTION_SIZE}
						justifyContent="center"
						onPress={() => {
							void handleSave();
						}}
						style={{ opacity: isSaving || isDeleting ? 0.6 : 1 }}
						width={HEADER_ACTION_SIZE}
					>
						<Icon
							color="white"
							icon="Check"
							size={theme.spacing.s20}
							strokeWidth={ICON_STROKE_WIDTH}
						/>
					</TouchableOpacityBox>
				) : (
					<Box height={HEADER_ACTION_SIZE} width={HEADER_ACTION_SIZE} />
				)}
			</Box>

			<KeyboardScreen testID="entry-summary-keyboard-screen">
				<Box gap="s18" paddingBottom="s32" paddingHorizontal="s20" paddingTop="s8">
					{isPlanned ? (
						<Box
							backgroundColor="surfaceMuted"
							borderRadius="s16"
							gap="s8"
							padding="s16"
						>
							<Text color="textPrimary" fontWeight="semibold" preset="body_14/20">
								Transação pendente
							</Text>
							<Text color="textSecondary" fontWeight="regular" preset="body_12/14">
								Lançamentos recorrentes pendentes ainda não existem como
								transação confirmada. Confirme o valor ou edite a conta em Contas
								→ Editar conta.
							</Text>
							<TouchableOpacityBox
								accessibilityRole="button"
								alignItems="center"
								backgroundColor="success"
								borderRadius="s16"
								marginTop="s8"
								onPress={() => {
									const reference = entry.recurringReferenceMonth;
									const [refYear, refMonth] = reference
										? reference.split("-").map(Number)
										: [];
									const now = new Date();
									navigation.replace("confirmTransaction", {
										entry,
										month:
											Number.isFinite(refMonth) && refMonth >= 1
												? refMonth
												: now.getMonth() + 1,
										year:
											Number.isFinite(refYear) && refYear > 0
												? refYear
												: now.getFullYear(),
									});
								}}
								paddingVertical="s14"
							>
								<Text color="white" fontWeight="semibold" preset="body_14/20">
									Confirmar transação
								</Text>
							</TouchableOpacityBox>
						</Box>
					) : null}

					<Box flexDirection="row" gap="s10">
						{(
							[
								{ id: "EXPENSE", label: "Saída" },
								{ id: "INCOME", label: "Entrada" },
							] as const
						).map((option) => (
							<TouchableOpacityBox
								key={option.id}
								alignItems="center"
								backgroundColor={
									transactionType === option.id ? "primary" : "surfaceMuted"
								}
								borderRadius="s50"
								disabled={!canEdit}
								flex={1}
								onPress={() => {
									if (!canEdit) {
										return;
									}
									setTransactionType(option.id);
								}}
								paddingVertical="s14"
								style={{ opacity: canEdit ? 1 : 0.7 }}
							>
								<Text
									color={
										transactionType === option.id ? "white" : "textPrimary"
									}
									fontWeight="semibold"
									preset="body_14/20"
								>
									{option.label}
								</Text>
							</TouchableOpacityBox>
						))}
					</Box>

					<SummaryField
						editable={canEdit}
						label="TÍTULO"
						onChangeText={canEdit ? setTitle : undefined}
						value={title}
					/>
					<SummaryField
						editable={canEdit}
						keyboardType="decimal-pad"
						label="VALOR (R$)"
						onChangeText={
							canEdit
								? (value) => setPriceDigits(extractCurrencyDigits(value) || "0")
								: undefined
						}
						value={formatCurrencyFromDigits(priceDigits || "0")}
					/>

					<Box gap="s8">
						<Text color="textSecondary" fontWeight="semibold" preset="body_12/14">
							CATEGORIA
						</Text>
						<ScrollView horizontal showsHorizontalScrollIndicator={false}>
							<Box flexDirection="row" gap="s8">
								{availableTags.map((tag) => {
									const selected = selectedTag === tag;
									return (
										<TouchableOpacityBox
											key={tag}
											alignItems="center"
											borderRadius="s50"
											disabled={!canEdit}
											flexDirection="row"
											gap="s8"
											onPress={() => {
												if (!canEdit) {
													return;
												}
												setSelectedTag(tag);
											}}
											paddingHorizontal="s14"
											paddingVertical="s10"
											style={{
												backgroundColor: selected
													? categoryColor
													: theme.colors.surfaceMuted,
												opacity: canEdit ? 1 : 0.75,
											}}
										>
											{selected ? (
												<Box
													backgroundColor="white"
													borderRadius="s50"
													height={CHIP_DOT_SIZE}
													width={CHIP_DOT_SIZE}
												/>
											) : null}
											<Text
												color={selected ? "white" : "textPrimary"}
												fontWeight="semibold"
												preset="body_14/20"
											>
												{tag}
											</Text>
										</TouchableOpacityBox>
									);
								})}
							</Box>
						</ScrollView>
					</Box>

					<SummaryField
						label="DATA"
						onPress={
							canEdit
								? () => setShowDatePicker((current) => !current)
								: undefined
						}
						trailing={
							<Icon
								color="neutral__06"
								icon="Calendar"
								size={CALENDAR_ICON_SIZE}
								strokeWidth={ICON_STROKE_WIDTH}
							/>
						}
						value={formatApiDate(toApiLocalDateTime(spentDate))}
					/>

					{canEdit && showDatePicker ? (
						<DateTimePicker
							display={Platform.OS === "ios" ? "spinner" : "default"}
							locale="pt-BR"
							mode="date"
							onChange={onDateChange}
							value={spentDate}
						/>
					) : null}

					<SummaryField
						editable={canEdit}
						label="DESCRIÇÃO"
						multiline
						onChangeText={canEdit ? setDescription : undefined}
						value={description}
					/>

					{canEdit ? (
						<TouchableOpacityBox
							accessibilityLabel="Excluir lançamento"
							accessibilityRole="button"
							alignItems="center"
							borderColor="error"
							borderRadius="s16"
							borderWidth={1}
							disabled={isSaving || isDeleting}
							flexDirection="row"
							gap="s8"
							justifyContent="center"
							marginTop="s8"
							onPress={handleDelete}
							paddingVertical="s14"
							style={{
								opacity: isSaving || isDeleting ? 0.5 : 1,
							}}
						>
							<Icon
								color="error"
								icon="Trash"
								size={theme.spacing.s18}
								strokeWidth={ICON_STROKE_WIDTH}
							/>
							<Text color="error" fontWeight="semibold" preset="body_14/20">
								{isDeleting ? "Excluindo..." : "Excluir lançamento"}
							</Text>
						</TouchableOpacityBox>
					) : null}

					{errorMessage ? (
						<Text color="error" fontWeight="medium" preset="body_12/14">
							{errorMessage}
						</Text>
					) : null}

					{isSaving ? (
						<Text color="textSecondary" fontWeight="medium" preset="body_12/14">
							Salvando...
						</Text>
					) : null}
				</Box>
			</KeyboardScreen>

			<Modal animationType="fade" transparent visible={successVisible}>
				<Box
					alignItems="center"
					flex={1}
					justifyContent="center"
					style={{ backgroundColor: "rgba(9, 34, 56, 0.35)" }}
				>
					<Box
						alignItems="center"
						backgroundColor="surface"
						borderRadius="s20"
						gap="s12"
						paddingHorizontal="s24"
						paddingVertical="s20"
					>
						<Icon color="success" icon="Check" size={28} strokeWidth={2} />
						<Text color="textPrimary" fontWeight="semibold" preset="body_14/20">
							Lançamento atualizado
						</Text>
					</Box>
				</Box>
			</Modal>
		</ScreenBackground>
	);
}

const styles = StyleSheet.create({
	fieldInput: {
		width: "100%",
		color: theme.colors.textPrimary,
		fontFamily: theme.fonts.medium,
		fontSize: 16,
		lineHeight: 22,
		padding: 0,
		minHeight: 22,
	},
	multilineInput: {
		minHeight: theme.spacing.s72,
		textAlignVertical: "top",
	},
});
