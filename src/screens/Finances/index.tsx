import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigation } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TextInput,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Icon } from "@components/Icon";
import { Text } from "@components/Text";
import type {
  CustomerGoal,
  GoalStatus,
  ProjectionRecurringItem,
} from "@domain/finances";
import { useFinances } from "@hooks/useFinances";
import type { TAppStackNavigationProp } from "@routes/types";
import { tabPageStore } from "@store/tabPageStore";
import { theme } from "@theme/theme";
import {
  currencyDigitsToNumber,
  extractCurrencyDigits,
  formatCurrencyFromDigits,
} from "@utils/currencyInput";

const ICON_STROKE = 2;
const MONTH_SHORT = [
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

type FinancesProps = {
  /** Quando true (tab), omite botão voltar. */
  embedded?: boolean;
};

type GoalFormState = {
  mode: "create" | "edit";
  id?: string;
  title: string;
  targetDigits: string;
  savedDigits: string;
  targetDate: string;
};

function statusLabel(status: GoalStatus): string {
  switch (status) {
    case "ACHIEVED":
      return "Atingida";
    case "ON_TRACK":
      return "No prazo";
    case "AT_RISK":
      return "Em risco";
    case "OVERDUE":
      return "Atrasada";
    default:
      return status;
  }
}

function statusColor(
  status: GoalStatus,
): "success" | "primary" | "secondary" | "error" {
  switch (status) {
    case "ACHIEVED":
      return "success";
    case "ON_TRACK":
      return "primary";
    case "AT_RISK":
      return "secondary";
    case "OVERDUE":
      return "error";
    default:
      return "primary";
  }
}

function formatGoalDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) {
    return iso;
  }
  const monthIndex = Number(match[2]) - 1;
  const month = MONTH_SHORT[monthIndex] ?? match[2];
  return `${match[3]} ${month} ${match[1]}`;
}

function formatMonthTitle(year: number, month: number): string {
  const label = MONTH_SHORT[month - 1] ?? String(month);
  return `${label} ${year}`;
}

function formatReferenceMonth(referenceMonth: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(referenceMonth.trim());
  if (!match) {
    return referenceMonth;
  }
  return formatMonthTitle(Number(match[1]), Number(match[2]));
}

function formatProjectionItemDetail(
  item: ProjectionRecurringItem,
  formatCurrency: (value?: number) => string,
): string {
  if (item.amountType === "VARIABLE") {
    return item.amount != null ? `~${formatCurrency(item.amount)}` : "Variável";
  }
  return `dia ${item.dueDay}`;
}

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function Finances({ embedded = false }: FinancesProps) {
  const navigation = useNavigation<TAppStackNavigationProp>();
  const insets = useSafeAreaInsets();
  const {
    summary,
    goals,
    projection,
    isLoading,
    isRefreshing,
    isSaving,
    errorMessage,
    balanceLabel,
    salaryLabel,
    totalExpensesLabel,
    surplusLabel,
    surplusPositive,
    hasEstimatedVariableExpenses,
    editingField,
    draftDisplay,
    openEdit,
    closeEdit,
    setDraft,
    saveEdit,
    showMonthClosingNotification,
    isMonthClosingModalOpen,
    isLoadingMonthClosing,
    monthClosingData,
    monthClosingDraftDisplay,
    monthClosingError,
    openMonthClosing,
    closeMonthClosing,
    setMonthClosingDraft,
    confirmMonthClosing,
    createGoal,
    updateGoal,
    deleteGoal,
    reload,
    formatCurrency,
    formatCompactCurrency,
  } = useFinances();

  const [goalForm, setGoalForm] = useState<GoalFormState | null>(null);
  const [savedOnlyGoal, setSavedOnlyGoal] = useState<CustomerGoal | null>(null);
  const [savedDigits, setSavedDigits] = useState("");
  const reloadRef = useRef(reload);
  reloadRef.current = reload;

  useEffect(() => {
    const unsubscribe = tabPageStore.subscribe((state, previous) => {
      if (
        state.activePage === "financas" &&
        previous.activePage !== "financas"
      ) {
        void reloadRef.current({ background: true });
      }
    });
    return unsubscribe;
  }, []);

  const openCreateGoal = useCallback(() => {
    setGoalForm({
      mode: "create",
      title: "",
      targetDigits: "",
      savedDigits: "",
      targetDate: todayIsoDate(),
    });
  }, []);

  const openEditGoal = useCallback((goal: CustomerGoal) => {
    setGoalForm({
      mode: "edit",
      id: goal.id,
      title: goal.title,
      targetDigits: String(Math.round(goal.targetAmount * 100)),
      savedDigits: String(Math.round(goal.savedAmount * 100)),
      targetDate: goal.targetDate.slice(0, 10),
    });
  }, []);

  const closeGoalForm = useCallback(() => {
    if (isSaving) {
      return;
    }
    setGoalForm(null);
  }, [isSaving]);

  const submitGoalForm = useCallback(async () => {
    if (!goalForm) {
      return;
    }
    const title = goalForm.title.trim();
    const targetAmount = currencyDigitsToNumber(goalForm.targetDigits);
    const savedAmount = currencyDigitsToNumber(goalForm.savedDigits);
    if (!title) {
      Alert.alert("Meta", "Informe o título.");
      return;
    }
    if (targetAmount < 0.01) {
      Alert.alert("Meta", "Informe um valor alvo válido.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(goalForm.targetDate)) {
      Alert.alert("Meta", "Data no formato AAAA-MM-DD.");
      return;
    }

    try {
      if (goalForm.mode === "create") {
        await createGoal({
          title,
          targetAmount,
          savedAmount: savedAmount > 0 ? savedAmount : undefined,
          targetDate: goalForm.targetDate,
        });
      } else if (goalForm.id) {
        await updateGoal(goalForm.id, {
          title,
          targetAmount,
          savedAmount,
          targetDate: goalForm.targetDate,
        });
      }
      setGoalForm(null);
    } catch {
      /* erro já no hook */
    }
  }, [createGoal, goalForm, updateGoal]);

  const confirmDeleteGoal = useCallback(
    (goal: CustomerGoal) => {
      Alert.alert("Excluir meta", `Remover "${goal.title}"?`, [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Excluir",
          style: "destructive",
          onPress: () => {
            void deleteGoal(goal.id);
          },
        },
      ]);
    },
    [deleteGoal],
  );

  const openSavedAmount = useCallback((goal: CustomerGoal) => {
    setSavedOnlyGoal(goal);
    setSavedDigits(String(Math.round(goal.savedAmount * 100)));
  }, []);

  const submitSavedAmount = useCallback(async () => {
    if (!savedOnlyGoal) {
      return;
    }
    const next = currencyDigitsToNumber(savedDigits);
    if (next < 0) {
      Alert.alert("Valor inválido", "Informe um valor válido.");
      return;
    }
    try {
      await updateGoal(savedOnlyGoal.id, { savedAmount: next });
      setSavedOnlyGoal(null);
      setSavedDigits("");
    } catch {
      /* erro já no hook */
    }
  }, [savedDigits, savedOnlyGoal, updateGoal]);

  const goalFormTargetDisplay = useMemo(
    () =>
      goalForm?.targetDigits
        ? formatCurrencyFromDigits(goalForm.targetDigits)
        : "",
    [goalForm?.targetDigits],
  );
  const goalFormSavedDisplay = useMemo(
    () =>
      goalForm?.savedDigits
        ? formatCurrencyFromDigits(goalForm.savedDigits)
        : "",
    [goalForm?.savedDigits],
  );
  const savedOnlyDisplay = useMemo(
    () => (savedDigits ? formatCurrencyFromDigits(savedDigits) : ""),
    [savedDigits],
  );

  return (
    <Box backgroundColor="primary" flex={1} style={{ paddingTop: insets.top }}>
      <StatusBar style="light" />

      <Box
        alignItems="center"
        flexDirection="row"
        paddingBottom="s16"
        paddingHorizontal="s20"
        paddingTop="s8"
      >
        {embedded ? null : (
          <TouchableOpacityBox
            accessibilityLabel="Voltar"
            accessibilityRole="button"
            alignItems="center"
            height={theme.spacing.s40}
            justifyContent="center"
            onPress={() => navigation.goBack()}
            width={theme.spacing.s40}
          >
            <Icon
              color="white"
              icon="ChevronLeft"
              size={theme.spacing.s24}
              strokeWidth={ICON_STROKE}
            />
          </TouchableOpacityBox>
        )}
        <Box flex={1} paddingLeft={embedded ? "s4" : "s8"}>
          <Text color="white" fontWeight="bold" preset="headline_24/32">
            Finanças
          </Text>
          <Text color="whiteMuted" fontWeight="regular" preset="body_14/20">
            Projeção e metas
          </Text>
        </Box>
      </Box>

      <Box
        backgroundColor="surfaceMuted"
        borderTopLeftRadius="s32"
        borderTopRightRadius="s32"
        flex={1}
        overflow="hidden"
      >
        {isLoading ? (
          <Box alignItems="center" flex={1} justifyContent="center">
            <ActivityIndicator color={theme.colors.primary} />
          </Box>
        ) : (
          <ScrollView
            contentContainerStyle={{
              gap: theme.spacing.s16,
              paddingBottom:
                insets.bottom +
                theme.spacing.s32 +
                (embedded ? theme.spacing.s100 : 0),
              paddingHorizontal: theme.spacing.s20,
              paddingTop: theme.spacing.s24,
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
            {showMonthClosingNotification ? (
              <TouchableOpacityBox
                accessibilityLabel="Fechamento de mês. Toque para conferir e atualizar seu saldo disponível."
                accessibilityRole="button"
                alignItems="center"
                backgroundColor="surface"
                borderRadius="s20"
                flexDirection="row"
                gap="s12"
                onPress={() => {
                  void openMonthClosing();
                }}
                padding="s16"
                style={{
                  borderColor: theme.colors.primary,
                  borderWidth: 1,
                }}
              >
                <Box
                  alignItems="center"
                  backgroundColor="primary"
                  borderRadius="s12"
                  height={theme.spacing.s40}
                  justifyContent="center"
                  width={theme.spacing.s40}
                >
                  <Icon
                    color="white"
                    icon="Bell"
                    size={20}
                    strokeWidth={ICON_STROKE}
                  />
                </Box>
                <Box flex={1} gap="s2">
                  <Text color="textPrimary" fontWeight="bold" preset="body_14/20">
                    Fechamento de mês
                  </Text>
                  <Text
                    color="textSecondary"
                    fontWeight="regular"
                    preset="body_12/14"
                  >
                    Início de mês! Toque para conferir e atualizar seu saldo.
                  </Text>
                </Box>
                <Icon
                  color="primary"
                  icon="ChevronRight"
                  size={18}
                  strokeWidth={ICON_STROKE}
                />
              </TouchableOpacityBox>
            ) : null}

            <TouchableOpacityBox
              accessibilityRole="button"
              backgroundColor="success"
              borderRadius="s20"
              gap="s8"
              onPress={() => openEdit("balance")}
              padding="s20"
              style={{ position: "relative" }}
            >
              <Text
                color="whiteMuted"
                fontWeight="semibold"
                preset="body_12/14"
              >
                SALDO DISPONÍVEL
              </Text>
              <Text color="white" fontWeight="bold" preset="headline_24/32">
                {balanceLabel}
              </Text>
              <Box
                style={{
                  bottom: theme.spacing.s12,
                  opacity: 0.55,
                  position: "absolute",
                  right: theme.spacing.s12,
                }}
              >
                <Icon
                  color="white"
                  icon="SquarePen"
                  size={14}
                  strokeWidth={2}
                />
              </Box>
            </TouchableOpacityBox>

            <Box flexDirection="row" gap="s12">
              <TouchableOpacityBox
                accessibilityRole="button"
                backgroundColor="surface"
                borderRadius="s20"
                flex={1}
                gap="s8"
                onPress={() => openEdit("salary")}
                padding="s16"
                style={{
                  borderColor: theme.colors.border,
                  borderWidth: 1,
                  position: "relative",
                }}
              >
                <Text
                  color="textSecondary"
                  fontWeight="semibold"
                  preset="body_12/14"
                >
                  SALÁRIO LÍQUIDO
                </Text>
                <Text
                  adjustsFontSizeToFit
                  color="textPrimary"
                  fontWeight="bold"
                  minimumFontScale={0.75}
                  numberOfLines={1}
                  preset="headline_18/24"
                >
                  {salaryLabel}
                </Text>
                <Text
                  color="textSecondary"
                  fontWeight="regular"
                  preset="body_12/14"
                >
                  por mês
                </Text>
                <Box
                  style={{
                    bottom: theme.spacing.s12,
                    opacity: 0.45,
                    position: "absolute",
                    right: theme.spacing.s12,
                  }}
                >
                  <Icon
                    color="textSecondary"
                    icon="SquarePen"
                    size={14}
                    strokeWidth={2}
                  />
                </Box>
              </TouchableOpacityBox>

              <Box
                backgroundColor="surface"
                borderRadius="s20"
                flex={1}
                gap="s8"
                padding="s16"
                style={{
                  borderColor: theme.colors.border,
                  borderWidth: 1,
                }}
              >
                <Text
                  color="textSecondary"
                  fontWeight="semibold"
                  preset="body_12/14"
                >
                  CONTAS DO MÊS
                </Text>
                <Text
                  adjustsFontSizeToFit
                  color="textPrimary"
                  fontWeight="bold"
                  minimumFontScale={0.75}
                  numberOfLines={1}
                  preset="headline_18/24"
                >
                  {totalExpensesLabel}
                </Text>
                <Text
                  color="textSecondary"
                  fontWeight="regular"
                  preset="body_12/14"
                >
                  por mês
                </Text>
              </Box>
            </Box>

            <Box
              backgroundColor={surplusPositive ? "success" : "error"}
              borderRadius="s16"
              padding="s16"
            >
              <Box
                alignItems="center"
                flexDirection="row"
                justifyContent="space-between"
              >
                <Text color="white" fontWeight="semibold" preset="body_14/20">
                  Sobra por mês
                </Text>
                <Text color="white" fontWeight="bold" preset="body_14/20">
                  {surplusLabel}
                </Text>
              </Box>
              {hasEstimatedVariableExpenses ? (
                <Text
                  color="white"
                  fontWeight="regular"
                  marginTop="s4"
                  preset="body_12/14"
                  style={{ alignSelf: "flex-end", opacity: 0.85 }}
                >
                  Estimando gastos variáveis
                </Text>
              ) : null}
            </Box>

            <Box
              alignItems="center"
              flexDirection="row"
              justifyContent="space-between"
              marginTop="s8"
            >
              <Text
                color="textPrimary"
                fontWeight="bold"
                preset="headline_20/25"
              >
                Metas
              </Text>
              <TouchableOpacityBox
                accessibilityRole="button"
                backgroundColor="success"
                borderRadius="s50"
                onPress={openCreateGoal}
                paddingHorizontal="s12"
                paddingVertical="s8"
              >
                <Text color="white" fontWeight="semibold" preset="body_12/14">
                  + Nova meta
                </Text>
              </TouchableOpacityBox>
            </Box>

            {goals.length === 0 ? (
              <Box
                backgroundColor="surface"
                borderRadius="s20"
                gap="s8"
                padding="s20"
                style={{
                  borderColor: theme.colors.border,
                  borderWidth: 1,
                }}
              >
                <Text
                  color="textPrimary"
                  fontWeight="semibold"
                  preset="body_14/20"
                >
                  Nenhuma meta definida
                </Text>
                <Text
                  color="textSecondary"
                  fontWeight="regular"
                  preset="body_12/14"
                >
                  Defina um valor que quer ter até uma data
                </Text>
              </Box>
            ) : (
              goals.map((goal) => {
                const progress = Math.min(
                  100,
                  Math.max(0, goal.progressPercentage),
                );
                const badgeColor = statusColor(goal.status);
                const goalMetrics =
                  goal.status !== "ACHIEVED"
                    ? [
                        {
                          label: "Faltam",
                          value: formatCurrency(goal.remainingAmount),
                        },
                        ...(goal.requiredMonthlySaving !== undefined
                          ? [
                              {
                                label: "Guardar/mês",
                                value: formatCurrency(
                                  goal.requiredMonthlySaving,
                                ),
                              },
                            ]
                          : []),
                        ...(goal.monthlySavingSharePercentage !== undefined
                          ? [
                              {
                                label: "Da sobra",
                                value: `${goal.monthlySavingSharePercentage.toFixed(0)}%`,
                              },
                            ]
                          : []),
                        ...(goal.estimatedCompletionMonth
                          ? [
                              {
                                label: "Previsão",
                                value: formatReferenceMonth(
                                  goal.estimatedCompletionMonth,
                                ),
                              },
                            ]
                          : []),
                      ]
                    : [];
                const goalMetricRows = [
                  goalMetrics.slice(0, 2),
                  goalMetrics.slice(2, 4),
                ].filter((row) => row.length > 0);
                return (
                  <Box
                    backgroundColor="surface"
                    borderRadius="s20"
                    gap="s12"
                    key={goal.id}
                    padding="s16"
                    style={{
                      borderColor: theme.colors.border,
                      borderWidth: 1,
                    }}
                  >
                    <Box
                      alignItems="flex-start"
                      flexDirection="row"
                      justifyContent="space-between"
                      gap="s8"
                    >
                      <Box flex={1} gap="s4">
                        <Text
                          color="textPrimary"
                          fontWeight="bold"
                          preset="body_14/20"
                        >
                          {goal.title}
                        </Text>
                        <Text
                          color="textSecondary"
                          fontWeight="regular"
                          preset="body_12/14"
                        >
                          até {formatGoalDate(goal.targetDate)}
                        </Text>
                      </Box>
                      <Box
                        backgroundColor={badgeColor}
                        borderRadius="s50"
                        paddingHorizontal="s10"
                        paddingVertical="s4"
                      >
                        <Text
                          color="white"
                          fontWeight="semibold"
                          preset="body_12/14"
                        >
                          {statusLabel(goal.status)}
                        </Text>
                      </Box>
                    </Box>

                    <Box
                      backgroundColor="surfaceMuted"
                      borderRadius="s50"
                      height={theme.spacing.s8}
                      overflow="hidden"
                      width="100%"
                    >
                      <Box
                        backgroundColor="success"
                        height={theme.spacing.s8}
                        style={{ width: `${progress}%` }}
                      />
                    </Box>

                    <Box
                      alignItems="center"
                      flexDirection="row"
                      justifyContent="space-between"
                    >
                      <TouchableOpacityBox
                        accessibilityRole="button"
                        onPress={() => openSavedAmount(goal)}
                      >
                        <Text
                          color="textSecondary"
                          fontWeight="regular"
                          preset="body_12/14"
                        >
                          Guardado: {formatCurrency(goal.savedAmount)}
                        </Text>
                      </TouchableOpacityBox>
                      <Text
                        color="textPrimary"
                        fontWeight="semibold"
                        preset="body_12/14"
                      >
                        Meta: {formatCurrency(goal.targetAmount)}
                      </Text>
                    </Box>

                    {goalMetricRows.length > 0 ? (
                      <Box
                        backgroundColor="surfaceMuted"
                        borderRadius="s14"
                        gap="s10"
                        padding="s12"
                      >
                        {goalMetricRows.map((row, rowIndex) => (
                          <Box
                            flexDirection="row"
                            gap="s12"
                            key={`${goal.id}-metrics-row-${rowIndex}`}
                          >
                            {row.map((metric) => (
                              <Box
                                flex={1}
                                gap="s2"
                                key={`${goal.id}-metric-${metric.label}`}
                              >
                                <Text
                                  color="textSecondary"
                                  fontWeight="regular"
                                  preset="body_12/14"
                                >
                                  {metric.label}
                                </Text>
                                <Text
                                  adjustsFontSizeToFit
                                  color="textPrimary"
                                  fontWeight="semibold"
                                  minimumFontScale={0.85}
                                  numberOfLines={1}
                                  preset="body_14/16"
                                >
                                  {metric.value}
                                </Text>
                              </Box>
                            ))}
                            {row.length === 1 ? <Box flex={1} /> : null}
                          </Box>
                        ))}
                      </Box>
                    ) : null}

                    <Box
                      flexDirection="row"
                      gap="s12"
                      justifyContent="flex-end"
                    >
                      <TouchableOpacityBox
                        accessibilityLabel="Editar meta"
                        accessibilityRole="button"
                        onPress={() => openEditGoal(goal)}
                        padding="s4"
                      >
                        <Icon
                          color="textSecondary"
                          icon="SquarePen"
                          size={18}
                          strokeWidth={ICON_STROKE}
                        />
                      </TouchableOpacityBox>
                      <TouchableOpacityBox
                        accessibilityLabel="Excluir meta"
                        accessibilityRole="button"
                        onPress={() => confirmDeleteGoal(goal)}
                        padding="s4"
                      >
                        <Icon
                          color="error"
                          icon="Trash"
                          size={18}
                          strokeWidth={ICON_STROKE}
                        />
                      </TouchableOpacityBox>
                    </Box>
                  </Box>
                );
              })
            )}

            <Box gap="s4" marginTop="s8">
              <Text
                color="textPrimary"
                fontWeight="bold"
                preset="headline_20/25"
              >
                Próximos meses
              </Text>
              <Text
                color="textSecondary"
                fontWeight="regular"
                preset="body_12/14"
              >
                Inclui valores fixos e estimativa de variáveis com histórico
              </Text>
            </Box>

            {projection.length === 0 ? (
              <Box
                backgroundColor="surface"
                borderRadius="s20"
                padding="s20"
                style={{
                  borderColor: theme.colors.border,
                  borderWidth: 1,
                }}
              >
                <Text
                  color="textSecondary"
                  fontWeight="regular"
                  preset="body_14/20"
                >
                  Sem projeção disponível.
                </Text>
              </Box>
            ) : (
              projection.map((monthItem) => {
                const negative = monthItem.projectedBalance < 0;
                return (
                  <Box
                    backgroundColor="surface"
                    borderRadius="s20"
                    gap="s10"
                    key={`${monthItem.year}-${monthItem.month}`}
                    padding="s16"
                    style={{
                      borderColor: theme.colors.border,
                      borderWidth: 1,
                    }}
                  >
                    <Box
                      alignItems="center"
                      flexDirection="row"
                      justifyContent="space-between"
                    >
                      <Box alignItems="center" flexDirection="row" gap="s8">
                        <Text
                          color="textPrimary"
                          fontWeight="bold"
                          preset="body_14/20"
                        >
                          {formatMonthTitle(monthItem.year, monthItem.month)}
                        </Text>
                        {monthItem.currentMonth ? (
                          <Box
                            backgroundColor="success"
                            borderRadius="s50"
                            paddingHorizontal="s10"
                            paddingVertical="s4"
                          >
                            <Text
                              color="white"
                              fontWeight="semibold"
                              preset="body_12/14"
                            >
                              Agora
                            </Text>
                          </Box>
                        ) : null}
                      </Box>
                      <Text
                        color={negative ? "error" : "textPrimary"}
                        fontWeight="bold"
                        preset="body_14/20"
                      >
                        {formatCompactCurrency(monthItem.projectedBalance)}
                      </Text>
                    </Box>

                    {!monthItem.currentMonth ? (
                      <Text
                        color="textSecondary"
                        fontWeight="regular"
                        preset="body_12/14"
                      >
                        +{formatCurrency(monthItem.totalIncome)} −{" "}
                        {formatCurrency(monthItem.totalExpenses)}
                      </Text>
                    ) : null}

                    {monthItem.incomes.length > 0 ||
                    monthItem.expenses.length > 0 ? (
                      <Box flexDirection="row" flexWrap="wrap" gap="s8">
                        {[
                          ...monthItem.incomes.map((item) => ({
                            kind: "income" as const,
                            item,
                          })),
                          ...monthItem.expenses.map((item) => ({
                            kind: "expense" as const,
                            item,
                          })),
                        ].map(({ kind, item }) => {
                          const isEstimatedVariable =
                            item.amountType === "VARIABLE" &&
                            item.amount != null;
                          return (
                            <Box
                              backgroundColor="surfaceMuted"
                              borderRadius="s50"
                              key={`${kind}-${item.id}-${item.title}`}
                              paddingHorizontal="s10"
                              paddingVertical="s6"
                            >
                              <Text
                                accessibilityLabel={
                                  isEstimatedVariable
                                    ? `${item.title}, valor estimado de ${formatCurrency(item.amount)}`
                                    : undefined
                                }
                                color="textSecondary"
                                fontWeight="medium"
                                preset="body_12/14"
                              >
                                {item.title} ·{" "}
                                {formatProjectionItemDetail(
                                  item,
                                  formatCurrency,
                                )}
                              </Text>
                            </Box>
                          );
                        })}
                      </Box>
                    ) : null}

                    {monthItem.goals.length > 0 ? (
                      <Box gap="s4">
                        {monthItem.goals.map((goal) => (
                          <Text
                            color="textSecondary"
                            fontWeight="regular"
                            key={goal.id}
                            preset="body_12/14"
                          >
                            {goal.title}: {formatCurrency(goal.savedAmount)} /{" "}
                            {formatCurrency(goal.targetAmount)}
                          </Text>
                        ))}
                      </Box>
                    ) : null}
                  </Box>
                );
              })
            )}

            {errorMessage ? (
              <Text color="error" fontWeight="medium" preset="body_12/14">
                {errorMessage}
              </Text>
            ) : null}
          </ScrollView>
        )}
      </Box>

      {/* Edit balance / salary */}
      <Modal
        animationType="fade"
        onRequestClose={closeEdit}
        transparent
        visible={Boolean(editingField)}
      >
        <Pressable onPress={closeEdit} style={styles.overlay}>
          <Pressable onPress={() => undefined} style={styles.sheet}>
            <Text color="textPrimary" fontWeight="bold" preset="headline_20/25">
              {editingField === "salary"
                ? "Salário líquido"
                : "Saldo disponível"}
            </Text>
            <TextInput
              autoFocus
              keyboardType="number-pad"
              onChangeText={setDraft}
              placeholder="R$ 0,00"
              placeholderTextColor={theme.colors.textSecondary}
              style={styles.input}
              value={draftDisplay}
            />
            <Box flexDirection="row" gap="s12" marginTop="s16">
              <TouchableOpacityBox
                accessibilityRole="button"
                alignItems="center"
                backgroundColor="surfaceMuted"
                borderRadius="s16"
                flex={1}
                onPress={closeEdit}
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
                  void saveEdit();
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

      {/* Month closing balance confirmation */}
      <Modal
        animationType="fade"
        onRequestClose={closeMonthClosing}
        transparent
        visible={isMonthClosingModalOpen}
      >
        <Pressable onPress={closeMonthClosing} style={styles.overlay}>
          <Pressable onPress={() => undefined} style={styles.sheet}>
            <Text color="textPrimary" fontWeight="bold" preset="headline_20/25">
              Fechamento de mês
            </Text>
            <Text
              color="textSecondary"
              fontWeight="regular"
              preset="body_12/14"
            >
              {monthClosingData?.referenceMonth
                ? `Resumo de ${formatReferenceMonth(monthClosingData.referenceMonth)}`
                : "Confira e atualize seu saldo para o novo mês"}
            </Text>

            {isLoadingMonthClosing ? (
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
                {monthClosingData ? (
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
                        {formatCurrency(monthClosingData.currentBalance)}
                      </Text>
                    </Box>

                    {monthClosingData.salary > 0 ? (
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
                          +{formatCurrency(monthClosingData.salary)}
                        </Text>
                      </Box>
                    ) : null}

                    {monthClosingData.totalIncome > 0 ? (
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
                          +{formatCurrency(monthClosingData.totalIncome)}
                        </Text>
                      </Box>
                    ) : null}

                    {monthClosingData.totalExpense > 0 ? (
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
                          −{formatCurrency(monthClosingData.totalExpense)}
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
                        color={
                          monthClosingData.closingBalance < 0
                            ? "error"
                            : "textPrimary"
                        }
                        fontWeight="bold"
                        preset="body_14/20"
                      >
                        {formatCurrency(monthClosingData.closingBalance)}
                      </Text>
                    </Box>
                  </Box>
                ) : null}

                {monthClosingError ? (
                  <Box gap="s8">
                    <Text
                      color="error"
                      fontWeight="medium"
                      preset="body_12/14"
                    >
                      {monthClosingError}
                    </Text>
                    {!monthClosingData ? (
                      <TouchableOpacityBox
                        accessibilityRole="button"
                        alignSelf="flex-start"
                        onPress={() => {
                          void openMonthClosing();
                        }}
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
                  onChangeText={setMonthClosingDraft}
                  placeholder="R$ 0,00"
                  placeholderTextColor={theme.colors.textSecondary}
                  style={styles.input}
                  value={monthClosingDraftDisplay}
                />
                {monthClosingData && monthClosingData.closingBalance < 0 ? (
                  <Text
                    color="error"
                    fontWeight="regular"
                    preset="body_12/14"
                  >
                    O saldo calculado ficou negativo (
                    {formatCurrency(monthClosingData.closingBalance)}). Informe
                    o valor desejado para o novo saldo.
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
                onPress={closeMonthClosing}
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
                disabled={isSaving || isLoadingMonthClosing}
                flex={1}
                onPress={() => {
                  void confirmMonthClosing();
                }}
                paddingVertical="s14"
                style={{
                  opacity: isSaving || isLoadingMonthClosing ? 0.6 : 1,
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

      {/* Goal create / edit */}
      <Modal
        animationType="fade"
        onRequestClose={closeGoalForm}
        transparent
        visible={Boolean(goalForm)}
      >
        <Pressable onPress={closeGoalForm} style={styles.overlay}>
          <Pressable onPress={() => undefined} style={styles.sheet}>
            <Text color="textPrimary" fontWeight="bold" preset="headline_20/25">
              {goalForm?.mode === "edit" ? "Editar meta" : "Nova meta"}
            </Text>
            <Text color="textSecondary" fontWeight="medium" preset="body_12/14">
              Título
            </Text>
            <TextInput
              onChangeText={(title) =>
                setGoalForm((current) =>
                  current ? { ...current, title } : current,
                )
              }
              placeholder="Ex.: Reserva de emergência"
              placeholderTextColor={theme.colors.textSecondary}
              style={styles.input}
              value={goalForm?.title ?? ""}
            />
            <Text color="textSecondary" fontWeight="medium" preset="body_12/14">
              Valor alvo
            </Text>
            <TextInput
              keyboardType="number-pad"
              onChangeText={(text) =>
                setGoalForm((current) =>
                  current
                    ? {
                        ...current,
                        targetDigits: extractCurrencyDigits(text),
                      }
                    : current,
                )
              }
              placeholder="R$ 0,00"
              placeholderTextColor={theme.colors.textSecondary}
              style={styles.input}
              value={goalFormTargetDisplay}
            />
            <Text color="textSecondary" fontWeight="medium" preset="body_12/14">
              Já guardado (opcional)
            </Text>
            <TextInput
              keyboardType="number-pad"
              onChangeText={(text) =>
                setGoalForm((current) =>
                  current
                    ? {
                        ...current,
                        savedDigits: extractCurrencyDigits(text),
                      }
                    : current,
                )
              }
              placeholder="R$ 0,00"
              placeholderTextColor={theme.colors.textSecondary}
              style={styles.input}
              value={goalFormSavedDisplay}
            />
            <Text color="textSecondary" fontWeight="medium" preset="body_12/14">
              Data alvo (AAAA-MM-DD)
            </Text>
            <TextInput
              autoCapitalize="none"
              onChangeText={(targetDate) =>
                setGoalForm((current) =>
                  current ? { ...current, targetDate } : current,
                )
              }
              placeholder="2027-06-30"
              placeholderTextColor={theme.colors.textSecondary}
              style={styles.input}
              value={goalForm?.targetDate ?? ""}
            />
            <Box flexDirection="row" gap="s12" marginTop="s16">
              <TouchableOpacityBox
                accessibilityRole="button"
                alignItems="center"
                backgroundColor="surfaceMuted"
                borderRadius="s16"
                flex={1}
                onPress={closeGoalForm}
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
                  void submitGoalForm();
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

      {/* Quick update savedAmount */}
      <Modal
        animationType="fade"
        onRequestClose={() => setSavedOnlyGoal(null)}
        transparent
        visible={Boolean(savedOnlyGoal)}
      >
        <Pressable
          onPress={() => setSavedOnlyGoal(null)}
          style={styles.overlay}
        >
          <Pressable onPress={() => undefined} style={styles.sheet}>
            <Text color="textPrimary" fontWeight="bold" preset="headline_20/25">
              Valor guardado
            </Text>
            <Text
              color="textSecondary"
              fontWeight="regular"
              preset="body_12/14"
            >
              {savedOnlyGoal?.title}
            </Text>
            <TextInput
              autoFocus
              keyboardType="number-pad"
              onChangeText={(text) =>
                setSavedDigits(extractCurrencyDigits(text))
              }
              placeholder="R$ 0,00"
              placeholderTextColor={theme.colors.textSecondary}
              style={styles.input}
              value={savedOnlyDisplay}
            />
            <Box flexDirection="row" gap="s12" marginTop="s16">
              <TouchableOpacityBox
                accessibilityRole="button"
                alignItems="center"
                backgroundColor="surfaceMuted"
                borderRadius="s16"
                flex={1}
                onPress={() => setSavedOnlyGoal(null)}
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
                  void submitSavedAmount();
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
    </Box>
  );
}

const styles = StyleSheet.create({
  overlay: {
    alignItems: "center",
    backgroundColor: "rgba(9, 34, 56, 0.45)",
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: theme.spacing.s24,
  },
  sheet: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadii.s20,
    gap: theme.spacing.s12,
    padding: theme.spacing.s20,
    width: "100%",
  },
  input: {
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadii.s16,
    borderWidth: 1,
    color: theme.colors.textPrimary,
    fontFamily: theme.fonts.semibold,
    fontSize: 16,
    marginTop: theme.spacing.s4,
    paddingHorizontal: theme.spacing.s16,
    paddingVertical: theme.spacing.s14,
  },
});
