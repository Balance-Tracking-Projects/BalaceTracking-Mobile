import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { Keyboard, RefreshControl, ScrollView } from "react-native";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Icon } from "@components/Icon";
import { Text } from "@components/Text";
import { useCosts } from "@hooks/useCosts";
import type { TAppTabCompositeNavigationProp } from "@routes/types";
import { entryHighlightStore } from "@store/entryHighlightStore";
import { tabPageStore } from "@store/tabPageStore";
import { theme } from "@theme/theme";
import { parseApiDateTime } from "@utils/parseApiDateTime";

import {
	SESSION_HEADER_CONTENT_HEIGHT,
	SESSION_HEADER_PADDING_BOTTOM,
	SESSION_HEADER_PADDING_TOP,
} from "../../sessionHeader";
import { CategoryPieSection } from "./CategoryPieSection";
import { CategoryRankSection } from "./CategoryRankSection";
import { GastosSessionSkeleton } from "./GastosSessionSkeleton";
import { MonthCalendarSection } from "./MonthCalendarSection";
import { RecentEntriesSection } from "./RecentEntriesSection";
import { YearMonthsSection } from "./YearMonthsSection";

const ICON_STROKE_WIDTH = 2;
const PERIOD_ICON_SIZE = theme.spacing.s20;
const BUDGET_BAR_HEIGHT = theme.spacing.s8;
const EDIT_BUTTON_SIZE = theme.spacing.s36;
const EDIT_ICON_SIZE = theme.spacing.s16;
const HIDDEN_VALUE = "••••••";

export function GastosSession() {
	const {
		mode,
		setMode,
		month,
		year,
		periodLabel,
		goToPreviousPeriod,
		goToNextPeriod,
		categories,
		rankCategories,
		items,
		annualMonths,
		monthlyAverageLabel,
		isLoading,
		errorMessage,
		totalSpentLabel,
		totalPlannedExpenseLabel,
		totalIncomeLabel,
		budgetLimit,
		budgetLimitLabel,
		budgetProgress,
		budgetPercentLabel,
		refreshCosts,
		reload,
		reloadBudget,
		formatCurrency,
	} = useCosts();
	const navigation = useNavigation<TAppTabCompositeNavigationProp>();
	const shouldReloadBudgetOnFocusRef = useRef(false);
	const scrollRef = useRef<ScrollView>(null);
	const reloadRef = useRef(reload);
	const reloadBudgetRef = useRef(reloadBudget);
	/** Evita refetch no mount (useCosts já carrega); só ao entrar na aba Gastos. */
	const previousPageRef = useRef(tabPageStore.getState().activePage);
	const highlightRequestId = entryHighlightStore((state) => state.requestId);
	const [selectedDay, setSelectedDay] = useState<number | null>(null);
	const [hideValues, setHideValues] = useState(false);
	const [keyboardHeight, setKeyboardHeight] = useState(0);

	reloadRef.current = reload;
	reloadBudgetRef.current = reloadBudget;

	useEffect(() => {
		const onShow = (event: { endCoordinates?: { height?: number } }) => {
			if (tabPageStore.getState().activePage !== "gastos") {
				return;
			}
			setKeyboardHeight(event.endCoordinates?.height ?? 0);
		};
		const onHide = () =>
			setKeyboardHeight((current) => (current === 0 ? current : 0));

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
	}, []);

	useEffect(() => {
		setSelectedDay(null);
	}, [month, year, mode]);

	useEffect(() => {
		if (!highlightRequestId) {
			return;
		}
		setMode("month");
		setSelectedDay(null);
		void reloadRef.current({ background: true });
		// Só reage ao pedido de highlight — `reload`/`setMode` mudam a cada render.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [highlightRequestId]);

	const scrollToEntryY = useCallback((y: number) => {
		scrollRef.current?.scrollTo({
			y: Math.max(y, 0),
			animated: true,
		});
	}, []);

	const handleEntriesUpdated = useCallback(() => {
		void reloadRef.current({ background: true });
	}, []);

	const categoryNames = useMemo(
		() => categories.map((category) => category.name),
		[categories],
	);

	useEffect(() => {
		// Subscribe sem re-render a cada troca de aba (só age ao entrar em Gastos).
		const unsubscribe = tabPageStore.subscribe((state, previous) => {
			const enteredGastos =
				state.activePage === "gastos" && previous.activePage !== "gastos";
			previousPageRef.current = state.activePage;

			if (!enteredGastos) {
				return;
			}

			setSelectedDay(null);
			if (shouldReloadBudgetOnFocusRef.current) {
				shouldReloadBudgetOnFocusRef.current = false;
				void reloadRef.current({ background: true });
				void reloadBudgetRef.current();
			} else {
				void reloadRef.current({ background: true, minStaleMs: 30_000 });
			}
		});

		return unsubscribe;
	}, []);

	useFocusEffect(
		useCallback(() => {
			// Retorno de stack (orçamento etc.) com a aba Gastos já ativa.
			if (tabPageStore.getState().activePage !== "gastos") {
				return;
			}
			if (!shouldReloadBudgetOnFocusRef.current) {
				return;
			}
			shouldReloadBudgetOnFocusRef.current = false;
			void reloadRef.current({ background: true });
			void reloadBudgetRef.current();
		}, []),
	);

	const openMonthlyBudget = useCallback(() => {
		shouldReloadBudgetOnFocusRef.current = true;
		navigation.navigate("setMonthlyBudget", {
			month,
			year,
			budget: budgetLimit,
		});
	}, [budgetLimit, month, navigation, year]);
	const openManageCategories = useCallback(() => {
		navigation.navigate("manageCategories");
	}, [navigation]);
	const visibleItems = useMemo(() => {
		if (mode !== "month" || selectedDay === null) {
			return items;
		}

		return items.filter((item) => {
			const raw = item.spentDate ?? item.createdDate;
			const date = parseApiDateTime(raw);
			return Boolean(date && date.getDate() === selectedDay);
		});
	}, [items, mode, selectedDay]);

	return (
		<Box flex={1}>
			<Box
				alignItems="center"
				flexDirection="row"
				justifyContent="space-between"
				paddingHorizontal="s24"
				style={{
					height:
						SESSION_HEADER_PADDING_TOP +
						SESSION_HEADER_CONTENT_HEIGHT +
						SESSION_HEADER_PADDING_BOTTOM,
					paddingBottom: SESSION_HEADER_PADDING_BOTTOM,
					paddingTop: SESSION_HEADER_PADDING_TOP,
				}}
			>
				<Text color="white" fontWeight="bold" preset="headline_24/32">
					Gastos
				</Text>

				<Box
					backgroundColor="whiteSubtle"
					borderRadius="s50"
					flexDirection="row"
					height={SESSION_HEADER_CONTENT_HEIGHT}
					padding="s4"
				>
					<TouchableOpacityBox
						accessibilityRole="button"
						alignItems="center"
						backgroundColor={mode === "month" ? "surface" : "transparent"}
						borderRadius="s50"
						justifyContent="center"
						onPress={() => setMode("month")}
						paddingHorizontal="s14"
					>
						<Text
							color={mode === "month" ? "textPrimary" : "whiteMuted"}
							fontWeight="semibold"
							preset="body_12/14"
						>
							Mês
						</Text>
					</TouchableOpacityBox>
					<TouchableOpacityBox
						accessibilityRole="button"
						alignItems="center"
						backgroundColor={mode === "year" ? "surface" : "transparent"}
						borderRadius="s50"
						justifyContent="center"
						onPress={() => setMode("year")}
						paddingHorizontal="s14"
					>
						<Text
							color={mode === "year" ? "textPrimary" : "whiteMuted"}
							fontWeight="semibold"
							preset="body_12/14"
						>
							Ano
						</Text>
					</TouchableOpacityBox>
				</Box>
			</Box>

			<Box
				backgroundColor="surfaceMuted"
				borderTopLeftRadius="s32"
				borderTopRightRadius="s32"
				flex={1}
				overflow="hidden"
			>
				<ScrollView
					ref={scrollRef}
					alwaysBounceVertical
					bounces
					contentContainerStyle={{
						paddingBottom:
							theme.spacing.s100 +
							theme.spacing.s24 +
							keyboardHeight,
						paddingHorizontal: theme.spacing.s20,
						paddingTop: theme.spacing.s20,
					}}
					keyboardDismissMode="on-drag"
					keyboardShouldPersistTaps="handled"
					refreshControl={
						<RefreshControl
							colors={[theme.colors.primary]}
							enabled={!isLoading}
							onRefresh={() => {
								void refreshCosts();
							}}
							progressBackgroundColor={theme.colors.surface}
							refreshing={false}
							tintColor={theme.colors.primary}
						/>
					}
					showsVerticalScrollIndicator={false}
				>
					<Box
						alignItems="center"
						flexDirection="row"
						justifyContent="center"
						marginBottom="s20"
					>
						<TouchableOpacityBox
							accessibilityLabel="Período anterior"
							accessibilityRole="button"
							alignItems="center"
							disabled={isLoading}
							height={theme.spacing.s40}
							justifyContent="center"
							onPress={goToPreviousPeriod}
							width={theme.spacing.s40}
						>
							<Icon
								color="textPrimary"
								icon="ChevronLeft"
								size={PERIOD_ICON_SIZE}
								strokeWidth={ICON_STROKE_WIDTH}
							/>
						</TouchableOpacityBox>
						<Text
							color="textPrimary"
							fontWeight="semibold"
							preset="body_16/20"
							style={{ minWidth: 120, textAlign: "center" }}
						>
							{periodLabel}
						</Text>
						<TouchableOpacityBox
							accessibilityLabel="Próximo período"
							accessibilityRole="button"
							alignItems="center"
							disabled={isLoading}
							height={theme.spacing.s40}
							justifyContent="center"
							onPress={goToNextPeriod}
							width={theme.spacing.s40}
						>
							<Icon
								color="textPrimary"
								icon="ChevronRight"
								size={PERIOD_ICON_SIZE}
								strokeWidth={ICON_STROKE_WIDTH}
							/>
						</TouchableOpacityBox>
					</Box>

					{isLoading ? (
						<GastosSessionSkeleton />
					) : errorMessage ? (
						<Box
							backgroundColor="surface"
							borderRadius="s20"
							marginBottom="s16"
							padding="s16"
							style={{
								borderColor: theme.colors.border,
								borderWidth: 1,
							}}
						>
							<Text color="error" fontWeight="regular" preset="body_14/20">
								{errorMessage}
							</Text>
						</Box>
					) : (
						<>
							<Box
								backgroundColor="midnight"
								borderRadius="s20"
								gap="s14"
								marginBottom="s16"
								padding="s20"
							>
								<Text
									color="whiteMuted"
									fontWeight="semibold"
									preset="body_12/14"
								>
									TOTAL GASTO
								</Text>
								<Box
									alignItems="center"
									flexDirection="row"
									justifyContent="space-between"
								>
									<Text
										color="white"
										fontWeight="bold"
										preset="headline_24/32"
										style={{ flex: 1, paddingRight: theme.spacing.s12 }}
									>
										{hideValues ? HIDDEN_VALUE : totalSpentLabel}
									</Text>
									<Box alignItems="center" flexDirection="row" gap="s8">
										<TouchableOpacityBox
											accessibilityLabel={
												hideValues
													? "Mostrar valores do total"
													: "Ocultar valores do total"
											}
											accessibilityRole="button"
											alignItems="center"
											backgroundColor="navy"
											borderRadius="s50"
											height={EDIT_BUTTON_SIZE}
											justifyContent="center"
											onPress={() => setHideValues((current) => !current)}
											width={EDIT_BUTTON_SIZE}
										>
											<Icon
												color="white"
												icon={hideValues ? "Eye" : "EyeOff"}
												size={EDIT_ICON_SIZE}
												strokeWidth={ICON_STROKE_WIDTH}
											/>
										</TouchableOpacityBox>
										{mode === "month" ? (
											<TouchableOpacityBox
												accessibilityLabel="Definir orçamento mensal"
												accessibilityRole="button"
												alignItems="center"
												backgroundColor="navy"
												borderRadius="s50"
												height={EDIT_BUTTON_SIZE}
												justifyContent="center"
												onPress={openMonthlyBudget}
												width={EDIT_BUTTON_SIZE}
											>
												<Icon
													color="white"
													icon="SquarePen"
													size={EDIT_ICON_SIZE}
													strokeWidth={ICON_STROKE_WIDTH}
												/>
											</TouchableOpacityBox>
										) : null}
									</Box>
								</Box>
								{mode === "year" && monthlyAverageLabel && !hideValues ? (
									<Text color="whiteMuted" fontWeight="regular" preset="body_12/14">
										Média mensal: {monthlyAverageLabel}
									</Text>
								) : null}

								{mode === "month" &&
								totalPlannedExpenseLabel &&
								!hideValues ? (
									<Text color="whiteMuted" fontWeight="regular" preset="body_12/14">
										Planejado: {totalPlannedExpenseLabel}
									</Text>
								) : null}

								{mode === "month" && totalIncomeLabel && !hideValues ? (
									<Text color="whiteMuted" fontWeight="regular" preset="body_12/14">
										Entradas: {totalIncomeLabel}
									</Text>
								) : null}

								{mode === "month" && budgetLimitLabel && !hideValues ? (
									<Box gap="s8">
										<Box
											alignItems="center"
											flexDirection="row"
											justifyContent="space-between"
										>
											<Text
												color="whiteMuted"
												fontWeight="regular"
												preset="body_12/14"
											>
												Orçamento mensal
											</Text>
											{budgetPercentLabel ? (
												<Text
													color="whiteMuted"
													fontWeight="semibold"
													preset="body_12/14"
												>
													{budgetPercentLabel}
												</Text>
											) : null}
										</Box>
										<Box
											backgroundColor="navy"
											borderRadius="s8"
											height={BUDGET_BAR_HEIGHT}
											overflow="hidden"
											width="100%"
										>
											<Box
												backgroundColor="success"
												borderRadius="s8"
												height={BUDGET_BAR_HEIGHT}
												style={{
													width: `${Math.round(budgetProgress * 100)}%`,
												}}
											/>
										</Box>
										<Text
											color="whiteMuted"
											fontWeight="regular"
											preset="body_12/14"
										>
											Limite: {budgetLimitLabel}
										</Text>
									</Box>
								) : null}
							</Box>

							<CategoryPieSection
								categories={categories}
								formatCurrency={formatCurrency}
								onAddCategory={openManageCategories}
							/>

							<CategoryRankSection
								categories={rankCategories}
								formatCurrency={formatCurrency}
								onAddCategory={openManageCategories}
							/>
							{mode === "month" ? (
								<MonthCalendarSection
									items={items}
									month={month}
									onSelectDay={setSelectedDay}
									selectedDay={selectedDay}
									year={year}
								/>
							) : null}
							{mode === "year" ? (
								<YearMonthsSection
									formatCurrency={formatCurrency}
									months={annualMonths}
								/>
							) : (
								<RecentEntriesSection
									categories={categoryNames}
									entries={visibleItems}
									formatCurrency={formatCurrency}
									month={month}
									onEntriesUpdated={handleEntriesUpdated}
									onRequestScrollToY={scrollToEntryY}
									year={year}
								/>
							)}
						</>
					)}
				</ScrollView>
			</Box>
		</Box>
	);
}
