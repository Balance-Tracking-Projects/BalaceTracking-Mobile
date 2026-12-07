import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
	Alert,
	Keyboard,
	Modal,
	Pressable,
	RefreshControl,
	ScrollView,
	StyleSheet,
	TextInput,
	type LayoutChangeEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Button } from "@components/Button";
import { Icon } from "@components/Icon";
import { Text } from "@components/Text";
import type { FinancialSummary } from "@domain/finances";
import { useContas, type ContaListItem } from "@hooks/useContas";
import type { TAppStackNavigationProp } from "@routes/types";
import { entryHighlightStore } from "@store/entryHighlightStore";
import { tabPageStore } from "@store/tabPageStore";
import { theme } from "@theme/theme";
import {
	currencyDigitsToNumber,
	extractCurrencyDigits,
	formatCurrencyFromDigits,
} from "@utils/currencyInput";

const HIGHLIGHT_MS = 2600;
const CONTENT_TOP_RADIUS = "s32" as const;
const CONTENT_TOP_RADIUS_PX = theme.borderRadii.s32;
const TAB_BAR_CLEARANCE = theme.spacing.s100;
const ICON_STROKE = 2;
const AVATAR_SIZE = theme.spacing.s40;
const HIDDEN_VALUE = "••••••";

type ContaRowProps = {
	item: ContaListItem;
	formatCurrency: (value?: number) => string;
	onPay: (item: ContaListItem) => void;
	onRegister: (item: ContaListItem) => void;
	onPress: (item: ContaListItem) => void;
};

const ContaTodayRow = memo(function ContaTodayRow({
	item,
	formatCurrency,
	onPay,
	onRegister,
	onPress,
}: ContaRowProps) {
	const amountLabel =
		item.amountType === "VARIABLE"
			? "variável"
			: formatCurrency(item.amount);

	return (
		<TouchableOpacityBox
			accessibilityRole="button"
			activeOpacity={0.88}
			alignItems="center"
			backgroundColor="surface"
			borderRadius="s20"
			flexDirection="row"
			gap="s12"
			onPress={() => onPress(item)}
			paddingHorizontal="s14"
			paddingVertical="s14"
			style={{ borderColor: theme.colors.error, borderWidth: 1 }}
		>
			<Box
				alignItems="center"
				backgroundColor="error"
				borderRadius="s50"
				height={AVATAR_SIZE}
				justifyContent="center"
				width={AVATAR_SIZE}
			>
				<Icon color="white" icon="CircleAlert" size={20} strokeWidth={ICON_STROKE} />
			</Box>

			<Box flex={1} gap="s2">
				<Text color="textPrimary" fontWeight="semibold" preset="body_14/20">
					{item.title}
				</Text>
				<Text color="textSecondary" fontWeight="regular" preset="body_12/14">
					Vence hoje · {item.tag}
				</Text>
			</Box>

			{item.amountType === "FIXED" ? (
				<Box alignItems="center" flexDirection="row" gap="s10">
					<Text color="textPrimary" fontWeight="semibold" preset="body_14/20">
						{amountLabel}
					</Text>
					<TouchableOpacityBox
						accessibilityLabel={`Pagar ${item.title}`}
						accessibilityRole="button"
						alignItems="center"
						backgroundColor="success"
						borderRadius="s50"
						height={theme.spacing.s32}
						justifyContent="center"
						onPress={() => onPay(item)}
						width={theme.spacing.s32}
					>
						<Icon color="white" icon="Check" size={16} strokeWidth={ICON_STROKE} />
					</TouchableOpacityBox>
				</Box>
			) : (
				<TouchableOpacityBox
					accessibilityRole="button"
					backgroundColor="primary"
					borderRadius="s50"
					onPress={() => onRegister(item)}
					paddingHorizontal="s12"
					paddingVertical="s8"
				>
					<Text color="white" fontWeight="semibold" preset="body_12/14">
						Registrar valor
					</Text>
				</TouchableOpacityBox>
			)}
		</TouchableOpacityBox>
	);
});

function StatusIcon({ status }: { status?: ContaListItem["status"] }) {
	if (status === "COMPLETED") {
		return (
			<Box
				alignItems="center"
				backgroundColor="success"
				borderRadius="s50"
				height={theme.spacing.s24}
				justifyContent="center"
				width={theme.spacing.s24}
			>
				<Icon color="white" icon="Check" size={12} strokeWidth={ICON_STROKE} />
			</Box>
		);
	}

	if (status === "OVERDUE") {
		return (
			<Box
				alignItems="center"
				backgroundColor="error"
				borderRadius="s50"
				height={theme.spacing.s24}
				justifyContent="center"
				width={theme.spacing.s24}
			>
				<Icon color="white" icon="CircleAlert" size={12} strokeWidth={ICON_STROKE} />
			</Box>
		);
	}

	return (
		<Box
			alignItems="center"
			backgroundColor="surfaceMuted"
			borderRadius="s50"
			height={theme.spacing.s24}
			justifyContent="center"
			width={theme.spacing.s24}
		>
			<Icon color="textSecondary" icon="Clock" size={12} strokeWidth={ICON_STROKE} />
		</Box>
	);
}

type AllContasRowProps = {
	item: ContaListItem;
	formatCurrency: (value?: number) => string;
	hideValues: boolean;
	showDivider: boolean;
	highlighted?: boolean;
	onPress: (item: ContaListItem) => void;
	onRowLayout?: (id: string, y: number) => void;
};

const AllContasRow = memo(function AllContasRow({
	item,
	formatCurrency,
	hideValues,
	showDivider,
	highlighted = false,
	onPress,
	onRowLayout,
}: AllContasRowProps) {
	const amountLabel =
		item.amountType === "VARIABLE"
			? "variável"
			: formatCurrency(item.amount);
	const valueLabel = hideValues ? HIDDEN_VALUE : amountLabel;

	const handleLayout = useCallback(
		(event: LayoutChangeEvent) => {
			onRowLayout?.(item.id, event.nativeEvent.layout.y);
		},
		[item.id, onRowLayout],
	);

	const handlePress = useCallback(() => {
		onPress(item);
	}, [item, onPress]);

	return (
		<>
			<TouchableOpacityBox
				accessibilityRole="button"
				activeOpacity={0.7}
				alignItems="center"
				flexDirection="row"
				onLayout={onRowLayout ? handleLayout : undefined}
				onPress={handlePress}
				paddingHorizontal="s12"
				paddingVertical="s14"
				style={
					highlighted
						? {
								backgroundColor: "rgba(42, 110, 158, 0.12)",
							}
						: undefined
				}
			>
				<Box flex={1.4} paddingRight="s6">
					<Text
						color="textPrimary"
						fontWeight="semibold"
						numberOfLines={1}
						preset="body_12/14"
					>
						{item.title}
					</Text>
				</Box>
				<Box alignItems="center" flex={0.7}>
					<Text color="textSecondary" fontWeight="regular" preset="body_12/14">
						{item.dueDay}
					</Text>
				</Box>
				<Box alignItems="center" flex={0.7}>
					<StatusIcon status={item.status} />
				</Box>
				<Box alignItems="flex-end" flex={1.2}>
					<Text color="textPrimary" fontWeight="semibold" preset="body_12/14">
						{valueLabel}
					</Text>
				</Box>
			</TouchableOpacityBox>
			{showDivider ? (
				<Box
					height={StyleSheet.hairlineWidth}
					marginLeft="s16"
					style={{ backgroundColor: theme.colors.border }}
				/>
			) : null}
		</>
	);
});

function useKeyboardBottomInset(enabled: boolean): number {
	const [keyboardHeight, setKeyboardHeight] = useState(0);

	useEffect(() => {
		if (!enabled) {
			setKeyboardHeight(0);
			return;
		}

		const onShow = (event: { endCoordinates?: { height?: number } }) => {
			setKeyboardHeight(event.endCoordinates?.height ?? 0);
		};
		const onHide = () => setKeyboardHeight(0);

		const showSub = Keyboard.addListener("keyboardWillShow", onShow);
		const hideSub = Keyboard.addListener("keyboardWillHide", onHide);
		const showSubAndroid = Keyboard.addListener("keyboardDidShow", onShow);
		const hideSubAndroid = Keyboard.addListener("keyboardDidHide", onHide);

		return () => {
			showSub.remove();
			hideSub.remove();
			showSubAndroid.remove();
			hideSubAndroid.remove();
		};
	}, [enabled]);

	return keyboardHeight;
}

type RegisterValueModalProps = {
	visible: boolean;
	title: string;
	isSubmitting: boolean;
	onConfirm: (amount: number) => Promise<void>;
	onClose: () => void;
};

const RegisterValueModal = memo(function RegisterValueModal({
	visible,
	title,
	isSubmitting,
	onConfirm,
	onClose,
}: RegisterValueModalProps) {
	const insets = useSafeAreaInsets();
	const keyboardHeight = useKeyboardBottomInset(visible);
	const [digits, setDigits] = useState("");

	useEffect(() => {
		if (visible) {
			setDigits("");
		}
	}, [visible]);

	const handleConfirm = () => {
		const amount = currencyDigitsToNumber(digits);
		if (amount <= 0) {
			Alert.alert("Valor inválido", "Informe o valor da conta.");
			return;
		}
		void onConfirm(amount);
	};

	return (
		<Modal
			animationType="fade"
			onRequestClose={onClose}
			transparent
			visible={visible}
		>
			<Box flex={1} justifyContent="flex-end">
				<Pressable onPress={onClose} style={StyleSheet.absoluteFill}>
					<Box
						style={[
							StyleSheet.absoluteFill,
							{ backgroundColor: "rgba(9, 34, 56, 0.4)" },
						]}
					/>
				</Pressable>
				<Box
					backgroundColor="surface"
					borderTopLeftRadius="s28"
					borderTopRightRadius="s28"
					gap="s16"
					paddingHorizontal="s20"
					paddingTop="s16"
					style={{
						marginBottom: keyboardHeight,
						paddingBottom: Math.max(insets.bottom, theme.spacing.s24),
					}}
				>
					<Text color="textPrimary" fontWeight="bold" preset="headline_20/25">
						Registrar valor
					</Text>
					<Text color="textSecondary" fontWeight="regular" preset="body_14/20">
						{title}
					</Text>
					<TextInput
						autoFocus
						keyboardType="decimal-pad"
						onChangeText={(value) => setDigits(extractCurrencyDigits(value))}
						placeholder="R$ 0,00"
						placeholderTextColor={theme.colors.neutral__06}
						style={styles.input}
						value={digits ? formatCurrencyFromDigits(digits) : ""}
					/>
					<Button
						disabled={isSubmitting}
						onPress={handleConfirm}
						title={isSubmitting ? "Salvando..." : "Confirmar"}
					/>
				</Box>
			</Box>
		</Modal>
	);
});

function EmptyList({ label }: { label: string }) {
	return (
		<Box
			backgroundColor="surface"
			borderRadius="s20"
			padding="s16"
			style={{ borderColor: theme.colors.border, borderWidth: 1 }}
		>
			<Text color="textSecondary" fontWeight="regular" preset="body_14/20">
				{label}
			</Text>
		</Box>
	);
}

type ContasSummaryCardProps = {
	summary: FinancialSummary;
	hideValues: boolean;
	formatCurrency: (value?: number) => string;
};

const ContasSummaryCard = memo(function ContasSummaryCard({
	summary,
	hideValues,
	formatCurrency,
}: ContasSummaryCardProps) {
	const totalLabel = hideValues
		? HIDDEN_VALUE
		: formatCurrency(summary.totalMonthlyExpenses);
	const fixedLabel = hideValues
		? HIDDEN_VALUE
		: formatCurrency(summary.monthlyFixedExpenses);
	const variableLabel = hideValues
		? HIDDEN_VALUE
		: summary.monthlyEstimatedVariableExpenses > 0
			? `~${formatCurrency(summary.monthlyEstimatedVariableExpenses)}`
			: formatCurrency(0);

	return (
		<Box
			backgroundColor="surface"
			borderRadius="s20"
			gap="s12"
			padding="s16"
			style={{ borderColor: theme.colors.border, borderWidth: 1 }}
		>
			<Box gap="s4">
				<Text
					color="textSecondary"
					fontWeight="semibold"
					preset="body_12/14"
				>
					GASTOS DO MÊS
				</Text>
				<Text
					adjustsFontSizeToFit
					color="textPrimary"
					fontWeight="bold"
					minimumFontScale={0.75}
					numberOfLines={1}
					preset="headline_24/32"
				>
					{totalLabel}
				</Text>
			</Box>

			<Box
				height={StyleSheet.hairlineWidth}
				style={{ backgroundColor: theme.colors.border }}
			/>

			<Box alignItems="center" flexDirection="row" gap="s12">
				<Box flex={1} gap="s2">
					<Text color="textSecondary" fontWeight="regular" preset="body_12/14">
						Fixos
					</Text>
					<Text
						adjustsFontSizeToFit
						color="textPrimary"
						fontWeight="semibold"
						minimumFontScale={0.8}
						numberOfLines={1}
						preset="body_14/20"
					>
						{fixedLabel}
					</Text>
				</Box>

				<Box
					alignSelf="stretch"
					style={{
						backgroundColor: theme.colors.border,
						width: StyleSheet.hairlineWidth,
					}}
				/>

				<Box flex={1} gap="s2">
					<Text color="textSecondary" fontWeight="regular" preset="body_12/14">
						Variáveis estimados
					</Text>
					<Text
						adjustsFontSizeToFit
						color="textPrimary"
						fontWeight="semibold"
						minimumFontScale={0.8}
						numberOfLines={1}
						preset="body_14/20"
					>
						{variableLabel}
					</Text>
				</Box>
			</Box>
		</Box>
	);
});

type ContasTableCardProps = {
	title: string;
	fixedItems: ContaListItem[];
	variableItems: ContaListItem[];
	hideValues: boolean;
	highlightedId: string | null;
	formatCurrency: (value?: number) => string;
	onPress: (item: ContaListItem) => void;
	onToggleHideValues: () => void;
	onRowLayout?: (id: string, y: number) => void;
	emptyLabel: string;
};

const ContasTableCard = memo(function ContasTableCard({
	title,
	fixedItems,
	variableItems,
	hideValues,
	highlightedId,
	formatCurrency,
	onPress,
	onToggleHideValues,
	onRowLayout,
	emptyLabel,
}: ContasTableCardProps) {
	const hasItems = fixedItems.length > 0 || variableItems.length > 0;

	return (
		<Box gap="s12">
			<Box
				alignItems="center"
				flexDirection="row"
				justifyContent="space-between"
			>
				<Text color="neutral__07" fontWeight="semibold" preset="body_12/14">
					{title}
				</Text>
				<TouchableOpacityBox
					accessibilityLabel={hideValues ? "Mostrar valores" : "Ocultar valores"}
					accessibilityRole="button"
					hitSlop={8}
					onPress={onToggleHideValues}
					padding="s4"
				>
					<Icon
						color="neutral__07"
						icon={hideValues ? "Eye" : "EyeOff"}
						size={18}
						strokeWidth={ICON_STROKE}
					/>
				</TouchableOpacityBox>
			</Box>

			{!hasItems ? (
				<EmptyList label={emptyLabel} />
			) : (
				<Box
					backgroundColor="surface"
					borderRadius="s20"
					overflow="hidden"
					style={{
						borderColor: theme.colors.border,
						borderWidth: 1,
					}}
				>
					<Box
						alignItems="center"
						flexDirection="row"
						paddingHorizontal="s12"
						paddingVertical="s10"
						style={{
							borderBottomColor: theme.colors.border,
							borderBottomWidth: 1,
						}}
					>
						<Box flex={1.4} paddingRight="s6">
							<Text
								color="textSecondary"
								fontWeight="semibold"
								preset="body_12/14"
							>
								Título
							</Text>
						</Box>
						<Box alignItems="center" flex={0.7}>
							<Text
								color="textSecondary"
								fontWeight="semibold"
								preset="body_12/14"
							>
								Dia
							</Text>
						</Box>
						<Box alignItems="center" flex={0.7}>
							<Text
								color="textSecondary"
								fontWeight="semibold"
								preset="body_12/14"
							>
								Status
							</Text>
						</Box>
						<Box alignItems="flex-end" flex={1.2}>
							<Text
								color="textSecondary"
								fontWeight="semibold"
								preset="body_12/14"
							>
								Valor
							</Text>
						</Box>
					</Box>

					{fixedItems.length > 0 ? (
						<>
							<Box paddingBottom="s4" paddingHorizontal="s16" paddingTop="s12">
								<Text
									color="textSecondary"
									fontWeight="semibold"
									preset="body_12/14"
								>
									VALOR FIXO
								</Text>
							</Box>
							{fixedItems.map((item, index) => (
								<AllContasRow
									formatCurrency={formatCurrency}
									hideValues={hideValues}
									highlighted={highlightedId === item.id}
									item={item}
									key={`fixed-${item.id}`}
									onPress={onPress}
									onRowLayout={onRowLayout}
									showDivider={
										index < fixedItems.length - 1 || variableItems.length > 0
									}
								/>
							))}
						</>
					) : null}

					{variableItems.length > 0 ? (
						<>
							<Box
								paddingBottom="s4"
								paddingHorizontal="s16"
								paddingTop={fixedItems.length > 0 ? "s12" : "s12"}
							>
								<Text
									color="textSecondary"
									fontWeight="semibold"
									preset="body_12/14"
								>
									VALOR VARIÁVEL
								</Text>
							</Box>
							{variableItems.map((item, index) => (
								<AllContasRow
									formatCurrency={formatCurrency}
									hideValues={hideValues}
									highlighted={highlightedId === item.id}
									item={item}
									key={`variable-${item.id}`}
									onPress={onPress}
									onRowLayout={onRowLayout}
									showDivider={index < variableItems.length - 1}
								/>
							))}
						</>
					) : null}
				</Box>
			)}
		</Box>
	);
});

export const Contas = memo(function Contas() {
	const navigation = useNavigation<TAppStackNavigationProp>();
	const insets = useSafeAreaInsets();
	const {
		summary,
		dueToday,
		fixedItems,
		variableItems,
		incomeFixedItems,
		incomeVariableItems,
		isLoading,
		isRefreshing,
		isMutating,
		errorMessage,
		reload,
		completeOne,
		payAllFixedDueToday,
		formatCurrency,
	} = useContas();

	const [hideValues, setHideValues] = useState(false);
	const [hideIncomeValues, setHideIncomeValues] = useState(false);
	const [registerTarget, setRegisterTarget] = useState<ContaListItem | null>(
		null,
	);
	const [highlightedId, setHighlightedId] = useState<string | null>(null);
	const scrollRef = useRef<ScrollView>(null);
	const rowOffsetRef = useRef<Record<string, number>>({});
	const reloadRef = useRef(reload);
	reloadRef.current = reload;
	const didFocusOnceRef = useRef(false);
	const highlightRequestId = entryHighlightStore((state) => state.requestId);
	const highlightEntryId = entryHighlightStore((state) => state.entryId);
	const highlightRecurringId = entryHighlightStore((state) => state.recurringId);

	const highlightTargetId = useMemo(
		() => highlightRecurringId ?? highlightEntryId,
		[highlightEntryId, highlightRecurringId],
	);

	useFocusEffect(
		useCallback(() => {
			if (!didFocusOnceRef.current) {
				didFocusOnceRef.current = true;
				return;
			}
			if (tabPageStore.getState().activePage === "contas") {
				void reloadRef.current({ background: true, minStaleMs: 30_000 });
			}
		}, []),
	);

	useEffect(() => {
		const unsubscribe = tabPageStore.subscribe((state, previous) => {
			if (state.activePage === "contas" && previous.activePage !== "contas") {
				void reloadRef.current({ background: true, minStaleMs: 30_000 });
			}
		});
		return unsubscribe;
	}, []);

	useEffect(() => {
		if (!highlightRequestId || !highlightTargetId) {
			return;
		}

		setHighlightedId(highlightTargetId);

		const scrollTimer = setTimeout(() => {
			const y = rowOffsetRef.current[highlightTargetId];
			if (typeof y === "number") {
				scrollRef.current?.scrollTo({ y: Math.max(y - 24, 0), animated: true });
			}
		}, 120);

		const clearTimer = setTimeout(() => {
			setHighlightedId(null);
			entryHighlightStore.getState().clear();
		}, HIGHLIGHT_MS);

		return () => {
			clearTimeout(scrollTimer);
			clearTimeout(clearTimer);
		};
	}, [highlightRequestId, highlightTargetId]);

	const openCreate = useCallback(() => {
		navigation.navigate("createConta");
	}, [navigation]);

	const openEdit = useCallback(
		(item: ContaListItem) => {
			navigation.navigate("editConta", { id: item.id });
		},
		[navigation],
	);

	const openRegister = useCallback((item: ContaListItem) => {
		setRegisterTarget(item);
	}, []);

	const closeRegisterModal = useCallback(() => {
		setRegisterTarget(null);
	}, []);

	const handlePay = useCallback(
		(item: ContaListItem) => {
			void completeOne(item.id, item.amount).catch(() => undefined);
		},
		[completeOne],
	);

	const handleRowLayout = useCallback((id: string, y: number) => {
		rowOffsetRef.current[id] = y;
	}, []);

	const toggleHideValues = useCallback(() => {
		setHideValues((current) => !current);
	}, []);

	const toggleHideIncomeValues = useCallback(() => {
		setHideIncomeValues((current) => !current);
	}, []);

	const handleRegisterConfirm = useCallback(
		async (amount: number) => {
			if (!registerTarget) {
				return;
			}

			try {
				await completeOne(registerTarget.id, amount);
				setRegisterTarget(null);
			} catch {
				/* erro no hook */
			}
		},
		[completeOne, registerTarget],
	);

	const hasIncomeContas =
		incomeFixedItems.length > 0 || incomeVariableItems.length > 0;

	return (
		<Box backgroundColor="primary" flex={1} style={{ paddingTop: insets.top }}>
			<StatusBar style="light" />

			<Box
				alignItems="center"
				flexDirection="row"
				justifyContent="space-between"
				paddingBottom="s16"
				paddingHorizontal="s24"
				paddingTop="s8"
			>
				<Box flex={1} paddingRight="s12">
					<Text color="white" fontWeight="bold" preset="headline_24/32">
						Contas
					</Text>
					<Text color="whiteMuted" fontWeight="regular" preset="body_14/20">
						Contas e assinaturas mensais
					</Text>
				</Box>
				<TouchableOpacityBox
					accessibilityLabel="Adicionar conta"
					accessibilityRole="button"
					alignItems="center"
					backgroundColor="secondary"
					borderRadius="s50"
					height={theme.spacing.s40}
					justifyContent="center"
					onPress={openCreate}
					width={theme.spacing.s40}
				>
					<Icon color="white" icon="Plus" size={22} strokeWidth={ICON_STROKE} />
				</TouchableOpacityBox>
			</Box>

			<Box
				backgroundColor="surfaceMuted"
				borderTopLeftRadius={CONTENT_TOP_RADIUS}
				borderTopRightRadius={CONTENT_TOP_RADIUS}
				flex={1}
				overflow="hidden"
				style={{
					borderTopLeftRadius: CONTENT_TOP_RADIUS_PX,
					borderTopRightRadius: CONTENT_TOP_RADIUS_PX,
				}}
			>
				<ScrollView
					ref={scrollRef}
					contentContainerStyle={{
						paddingHorizontal: theme.spacing.s20,
						paddingTop: theme.spacing.s24,
						paddingBottom: TAB_BAR_CLEARANCE + insets.bottom,
						gap: theme.spacing.s24,
					}}
					refreshControl={
						<RefreshControl
							onRefresh={() => {
								void reload({ background: true });
							}}
							refreshing={isRefreshing}
							tintColor={theme.colors.primary}
						/>
					}
					showsVerticalScrollIndicator={false}
				>
					{isLoading ? (
						<Box gap="s16" paddingVertical="s8">
							{[0, 1, 2].map((index) => (
								<Box
									backgroundColor="surface"
									borderRadius="s20"
									height={theme.spacing.s72}
									key={`contas-skeleton-${index}`}
									opacity={0.7}
								/>
							))}
						</Box>
					) : (
						<>
							{summary ? (
								<ContasSummaryCard
									formatCurrency={formatCurrency}
									hideValues={hideValues}
									summary={summary}
								/>
							) : null}

							<Box gap="s12">
								<Text color="textPrimary" fontWeight="bold" preset="headline_20/25">
									Para hoje
								</Text>

								{dueToday.some((item) => item.amountType === "FIXED") ? (
									<TouchableOpacityBox
										accessibilityRole="button"
										alignItems="center"
										alignSelf="flex-start"
										backgroundColor="success"
										borderRadius="s50"
										disabled={isMutating}
										flexDirection="row"
										gap="s8"
										onPress={() => {
											void payAllFixedDueToday().catch(() => undefined);
										}}
										paddingHorizontal="s14"
										paddingVertical="s10"
									>
										<Icon
											color="white"
											icon="Check"
											size={16}
											strokeWidth={ICON_STROKE}
										/>
										<Text color="white" fontWeight="semibold" preset="body_12/14">
											Pagar todos os fixos
										</Text>
									</TouchableOpacityBox>
								) : null}

								{dueToday.length === 0 ? (
									<EmptyList label="Nada pendente para hoje." />
								) : (
									dueToday.map((item) => (
										<ContaTodayRow
											formatCurrency={formatCurrency}
											item={item}
											key={`today-${item.id}`}
											onPay={handlePay}
											onPress={openEdit}
											onRegister={openRegister}
										/>
									))
								)}
							</Box>

							<ContasTableCard
								emptyLabel="Nenhuma conta cadastrada."
								fixedItems={fixedItems}
								formatCurrency={formatCurrency}
								hideValues={hideValues}
								highlightedId={highlightedId}
								onPress={openEdit}
								onRowLayout={handleRowLayout}
								onToggleHideValues={toggleHideValues}
								title="TODAS AS CONTAS"
								variableItems={variableItems}
							/>

							{hasIncomeContas ? (
								<ContasTableCard
									emptyLabel="Nenhuma entrada recorrente."
									fixedItems={incomeFixedItems}
									formatCurrency={formatCurrency}
									hideValues={hideIncomeValues}
									highlightedId={highlightedId}
									onPress={openEdit}
									onRowLayout={handleRowLayout}
									onToggleHideValues={toggleHideIncomeValues}
									title="ENTRADAS RECORRENTES"
									variableItems={incomeVariableItems}
								/>
							) : null}

							{errorMessage ? (
								<Text color="error" fontWeight="medium" preset="body_12/14">
									{errorMessage}
								</Text>
							) : null}
						</>
					)}
				</ScrollView>
			</Box>

			{registerTarget ? (
				<RegisterValueModal
					isSubmitting={isMutating}
					onClose={closeRegisterModal}
					onConfirm={handleRegisterConfirm}
					title={registerTarget.title}
					visible
				/>
			) : null}
		</Box>
	);
});

const styles = StyleSheet.create({
	input: {
		borderColor: theme.colors.border,
		borderRadius: theme.borderRadii.s16,
		borderWidth: 1,
		color: theme.colors.textPrimary,
		fontFamily: theme.fonts.medium,
		fontSize: 14,
		paddingHorizontal: theme.spacing.s16,
		paddingVertical: theme.spacing.s14,
	},
});
