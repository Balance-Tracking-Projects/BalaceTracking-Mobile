import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigation } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Icon } from "@components/Icon";
import { Text } from "@components/Text";
import type {
  CustomerGoal,
  FinancialProjectionMonth,
  GoalStatus,
} from "@domain/finances";
import { useFinances } from "@hooks/useFinances";
import type { TAppStackNavigationProp } from "@routes/types";
import { tabPageStore } from "@store/tabPageStore";
import { theme } from "@theme/theme";

import { EditFinancialModal } from "./components/EditFinancialModal";
import { GoalFormModal, type GoalFormTarget } from "./components/GoalFormModal";
import { MonthClosingModal } from "./components/MonthClosingModal";
import { SavedAmountModal } from "./components/SavedAmountModal";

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

function formatProjectionCountSummary(
  incomesCount: number,
  expensesCount: number,
): string {
  const parts: string[] = [];
  if (incomesCount > 0) {
    parts.push(`${incomesCount} entrada${incomesCount === 1 ? "" : "s"}`);
  }
  if (expensesCount > 0) {
    parts.push(`${expensesCount} conta${expensesCount === 1 ? "" : "s"}`);
  }
  return parts.join(" · ");
}

function dateToIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function todayIsoDate(): string {
  return dateToIsoDate(new Date());
}

type GoalCardProps = {
  goal: CustomerGoal;
  formatCurrency: (value?: number) => string;
  onOpenSavedAmount: (goal: CustomerGoal) => void;
  onEdit: (goal: CustomerGoal) => void;
  onDelete: (goal: CustomerGoal) => void;
};

const GoalCard = memo(function GoalCard({
  goal,
  formatCurrency,
  onOpenSavedAmount,
  onEdit,
  onDelete,
}: GoalCardProps) {
  const progress = Math.min(100, Math.max(0, goal.progressPercentage));
  const badgeColor = statusColor(goal.status);
  const goalMetrics = useMemo(
    () =>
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
                    value: formatCurrency(goal.requiredMonthlySaving),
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
                    value: formatReferenceMonth(goal.estimatedCompletionMonth),
                  },
                ]
              : []),
          ]
        : [],
    [
      formatCurrency,
      goal.estimatedCompletionMonth,
      goal.monthlySavingSharePercentage,
      goal.remainingAmount,
      goal.requiredMonthlySaving,
      goal.status,
    ],
  );
  const goalMetricRows = useMemo(
    () =>
      [goalMetrics.slice(0, 2), goalMetrics.slice(2, 4)].filter(
        (row) => row.length > 0,
      ),
    [goalMetrics],
  );

  return (
    <Box
      backgroundColor="surface"
      borderRadius="s20"
      gap="s12"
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
          <Text color="textPrimary" fontWeight="bold" preset="body_14/20">
            {goal.title}
          </Text>
          <Text color="textSecondary" fontWeight="regular" preset="body_12/14">
            até {formatGoalDate(goal.targetDate)}
          </Text>
        </Box>
        <Box
          backgroundColor={badgeColor}
          borderRadius="s50"
          paddingHorizontal="s10"
          paddingVertical="s4"
        >
          <Text color="white" fontWeight="semibold" preset="body_12/14">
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
          onPress={() => onOpenSavedAmount(goal)}
        >
          <Text color="textSecondary" fontWeight="regular" preset="body_12/14">
            Guardado: {formatCurrency(goal.savedAmount)}
          </Text>
        </TouchableOpacityBox>
        <Text color="textPrimary" fontWeight="semibold" preset="body_12/14">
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

      <Box flexDirection="row" gap="s12" justifyContent="flex-end">
        <TouchableOpacityBox
          accessibilityLabel="Editar meta"
          accessibilityRole="button"
          onPress={() => onEdit(goal)}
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
          onPress={() => onDelete(goal)}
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
});

type ProjectionMonthCardProps = {
  monthItem: FinancialProjectionMonth;
  monthKey: string;
  isExpanded: boolean;
  onToggle: (monthKey: string) => void;
  formatCurrency: (value?: number) => string;
  formatCompactCurrency: (value: number) => string;
};

const ProjectionMonthCard = memo(function ProjectionMonthCard({
  monthItem,
  monthKey,
  isExpanded,
  onToggle,
  formatCurrency,
  formatCompactCurrency,
}: ProjectionMonthCardProps) {
  const negative = monthItem.projectedBalance < 0;
  const projectionEntries = useMemo(
    () =>
      [
        ...monthItem.incomes.map((item) => ({
          kind: "income" as const,
          item,
        })),
        ...monthItem.expenses.map((item) => ({
          kind: "expense" as const,
          item,
        })),
      ].sort((a, b) => a.item.dueDay - b.item.dueDay),
    [monthItem.expenses, monthItem.incomes],
  );

  return (
    <Box
      backgroundColor="surface"
      borderRadius="s20"
      gap="s10"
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
          <Text color="textPrimary" fontWeight="bold" preset="body_14/20">
            {formatMonthTitle(monthItem.year, monthItem.month)}
          </Text>
          {monthItem.currentMonth ? (
            <Box
              backgroundColor="success"
              borderRadius="s50"
              paddingHorizontal="s10"
              paddingVertical="s4"
            >
              <Text color="white" fontWeight="semibold" preset="body_12/14">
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
        <Text color="textSecondary" fontWeight="regular" preset="body_12/14">
          +{formatCurrency(monthItem.totalIncome)} −{" "}
          {formatCurrency(monthItem.totalExpenses)}
        </Text>
      ) : null}

      {projectionEntries.length > 0 ? (
        <>
          <TouchableOpacityBox
            accessibilityRole="button"
            alignItems="center"
            backgroundColor="surfaceMuted"
            borderRadius="s12"
            flexDirection="row"
            justifyContent="space-between"
            onPress={() => onToggle(monthKey)}
            paddingHorizontal="s12"
            paddingVertical="s8"
          >
            <Text
              color="textSecondary"
              fontWeight="medium"
              preset="body_12/14"
            >
              {formatProjectionCountSummary(
                monthItem.incomes.length,
                monthItem.expenses.length,
              )}
            </Text>
            <Box alignItems="center" flexDirection="row" gap="s4">
              <Text color="primary" fontWeight="semibold" preset="body_12/14">
                {isExpanded ? "Ocultar" : "Detalhes"}
              </Text>
              <Box
                style={{
                  transform: [{ rotate: isExpanded ? "180deg" : "0deg" }],
                }}
              >
                <Icon
                  color="primary"
                  icon="ChevronDown"
                  size={14}
                  strokeWidth={ICON_STROKE}
                />
              </Box>
            </Box>
          </TouchableOpacityBox>

          {isExpanded ? (
            <Box
              backgroundColor="surfaceMuted"
              borderRadius="s14"
              paddingHorizontal="s12"
              paddingVertical="s4"
            >
              {projectionEntries.map(({ kind, item }, index) => {
                const isIncome = kind === "income";
                const hasAmount = item.amount != null;
                const amountLabel =
                  item.amountType === "VARIABLE"
                    ? hasAmount
                      ? `${isIncome ? "+~" : "~"}${formatCurrency(item.amount)}`
                      : "Variável"
                    : hasAmount
                      ? `${isIncome ? "+" : ""}${formatCurrency(item.amount)}`
                      : "—";

                return (
                  <Box key={`${kind}-${item.id}-${item.title}`}>
                    {index > 0 ? (
                      <Box
                        style={{
                          backgroundColor: theme.colors.border,
                          height: StyleSheet.hairlineWidth,
                        }}
                      />
                    ) : null}
                    <Box
                      alignItems="center"
                      flexDirection="row"
                      gap="s8"
                      justifyContent="space-between"
                      paddingVertical="s8"
                    >
                      <Box flex={1} gap="s2">
                        <Text
                          color="textPrimary"
                          fontWeight="medium"
                          numberOfLines={1}
                          preset="body_12/14"
                        >
                          {item.title}
                        </Text>
                        <Text
                          color="textSecondary"
                          fontWeight="regular"
                          preset="body_10/16"
                        >
                          {item.amountType === "VARIABLE"
                            ? `dia ${item.dueDay} · variável`
                            : `dia ${item.dueDay}`}
                        </Text>
                      </Box>
                      <Text
                        color={
                          isIncome
                            ? "success"
                            : item.amountType === "FIXED"
                              ? "textPrimary"
                              : "textSecondary"
                        }
                        fontWeight={
                          item.amountType === "FIXED"
                            ? "semibold"
                            : hasAmount
                              ? "medium"
                              : "regular"
                        }
                        preset="body_12/14"
                      >
                        {amountLabel}
                      </Text>
                    </Box>
                  </Box>
                );
              })}
            </Box>
          ) : null}
        </>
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
});

export const Finances = memo(function Finances({
  embedded = false,
}: FinancesProps) {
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
    estimatedBalance,
    editingField,
    openEdit,
    closeEdit,
    saveEdit,
    showMonthClosingNotification,
    isMonthClosingModalOpen,
    isLoadingMonthClosing,
    monthClosingData,
    monthClosingError,
    openMonthClosing,
    closeMonthClosing,
    confirmMonthClosing,
    createGoal,
    updateGoal,
    deleteGoal,
    reload,
    formatCurrency,
    formatCompactCurrency,
  } = useFinances();

  const [goalForm, setGoalForm] = useState<GoalFormTarget | null>(null);
  const [expandedProjectionKeys, setExpandedProjectionKeys] = useState<
    Record<string, boolean>
  >({});
  const [savedOnlyGoal, setSavedOnlyGoal] = useState<CustomerGoal | null>(null);
  const reloadRef = useRef(reload);
  reloadRef.current = reload;

  useEffect(() => {
    const unsubscribe = tabPageStore.subscribe((state, previous) => {
      if (
        state.activePage === "financas" &&
        previous.activePage !== "financas"
      ) {
        void reloadRef.current({ background: true, minStaleMs: 30_000 });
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

  const toggleProjectionMonth = useCallback((monthKey: string) => {
    setExpandedProjectionKeys((current) => ({
      ...current,
      [monthKey]: !current[monthKey],
    }));
  }, []);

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
  }, []);

  const closeSavedAmount = useCallback(() => {
    if (isSaving) {
      return;
    }
    setSavedOnlyGoal(null);
  }, [isSaving]);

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
              goals.map((goal) => (
                <GoalCard
                  formatCurrency={formatCurrency}
                  goal={goal}
                  key={goal.id}
                  onDelete={confirmDeleteGoal}
                  onEdit={openEditGoal}
                  onOpenSavedAmount={openSavedAmount}
                />
              ))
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
                const monthKey = `${monthItem.year}-${monthItem.month}`;
                return (
                  <ProjectionMonthCard
                    formatCompactCurrency={formatCompactCurrency}
                    formatCurrency={formatCurrency}
                    isExpanded={Boolean(expandedProjectionKeys[monthKey])}
                    key={monthKey}
                    monthItem={monthItem}
                    monthKey={monthKey}
                    onToggle={toggleProjectionMonth}
                  />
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

      {editingField ? (
        <EditFinancialModal
          estimatedBalance={estimatedBalance}
          field={editingField}
          formatCurrency={formatCurrency}
          initialAmount={
            editingField === "salary" ? summary.salary : summary.balance
          }
          isSaving={isSaving}
          onClose={closeEdit}
          onSave={saveEdit}
        />
      ) : null}

      {isMonthClosingModalOpen ? (
        <MonthClosingModal
          data={monthClosingData}
          errorMessage={monthClosingError}
          fallbackBalance={summary.balance}
          formatCurrency={formatCurrency}
          formatReferenceMonth={formatReferenceMonth}
          isLoading={isLoadingMonthClosing}
          isSaving={isSaving}
          onClose={closeMonthClosing}
          onConfirm={confirmMonthClosing}
          onRetry={() => {
            void openMonthClosing();
          }}
        />
      ) : null}

      {goalForm ? (
        <GoalFormModal
          formatGoalDate={formatGoalDate}
          initialForm={goalForm}
          isSaving={isSaving}
          onClose={closeGoalForm}
          onCreateGoal={createGoal}
          onUpdateGoal={updateGoal}
        />
      ) : null}

      {savedOnlyGoal ? (
        <SavedAmountModal
          goal={savedOnlyGoal}
          isSaving={isSaving}
          onClose={closeSavedAmount}
          onUpdateGoal={updateGoal}
        />
      ) : null}
    </Box>
  );
});
