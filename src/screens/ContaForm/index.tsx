import DateTimePicker, {
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  TextInput,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Button } from "@components/Button";
import { Icon } from "@components/Icon";
import { KeyboardScreen } from "@components/KeyboardScreen";
import { ScreenBackground } from "@components/ScreenBackground";
import { Text } from "@components/Text";
import type {
  AmountType,
  CreateRecurringInput,
  TransactionType,
} from "@domain/recurring";
import { useContas } from "@hooks/useContas";
import { useTags } from "@hooks/useTags";
import type { AppRouteProp, TAppStackNavigationProp } from "@routes/types";
import { contasStore } from "@store/contasStore";
import { entryHighlightStore } from "@store/entryHighlightStore";
import { tabPageStore } from "@store/tabPageStore";
import { theme } from "@theme/theme";
import {
  currencyDigitsToNumber,
  extractCurrencyDigits,
  formatCurrencyFromDigits,
} from "@utils/currencyInput";
import { DEFAULT_TAGS } from "@utils/defaultTags";
import { toYearMonth } from "@utils/parseApiDateTime";

const ICON_STROKE = 2;
const MONTH_LABELS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
] as const;
const MONTH_API_NAMES = [
  "JANUARY",
  "FEBRUARY",
  "MARCH",
  "APRIL",
  "MAY",
  "JUNE",
  "JULY",
  "AUGUST",
  "SEPTEMBER",
  "OCTOBER",
  "NOVEMBER",
  "DECEMBER",
] as const;
const MONTH_SHORT_LABELS = [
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
const NATIVE_PICKER_HEIGHT = 216;
const END_MONTH_FORMATTER = new Intl.DateTimeFormat("pt-BR", {
  month: "long",
  year: "numeric",
});

const inputStyle = {
  borderColor: theme.colors.border,
  borderRadius: theme.borderRadii.s16,
  borderWidth: 1,
  color: theme.colors.textPrimary,
  fontFamily: theme.fonts.medium,
  fontSize: 14,
  paddingHorizontal: theme.spacing.s16,
  paddingVertical: theme.spacing.s14,
} as const;

const fieldBorderStyle = {
  borderColor: theme.colors.border,
  borderWidth: 1,
} as const;

/** Seleção mês/ano sem componente nativo extra (evita RNCPicker). */
function MonthYearSelector({
  value,
  onChange,
}: {
  value: Date;
  onChange: (next: Date) => void;
}) {
  const selectedMonth = value.getMonth();
  const selectedYear = value.getFullYear();

  const setMonth = (month: number) => {
    if (month === selectedMonth) {
      return;
    }
    onChange(new Date(selectedYear, month, 1));
  };

  const setYear = (year: number) => {
    if (year === selectedYear) {
      return;
    }
    onChange(new Date(year, selectedMonth, 1));
  };

  return (
    <Box gap="s16" paddingBottom="s8" paddingHorizontal="s16">
      <Box
        alignItems="center"
        flexDirection="row"
        justifyContent="center"
        gap="s16"
      >
        <TouchableOpacityBox
          accessibilityLabel="Ano anterior"
          accessibilityRole="button"
          alignItems="center"
          backgroundColor="surfaceMuted"
          borderRadius="s50"
          height={theme.spacing.s40}
          justifyContent="center"
          onPress={() => setYear(selectedYear - 1)}
          width={theme.spacing.s40}
        >
          <Icon
            color="textPrimary"
            icon="ChevronLeft"
            size={20}
            strokeWidth={ICON_STROKE}
          />
        </TouchableOpacityBox>
        <Text color="textPrimary" fontWeight="bold" preset="headline_20/25">
          {selectedYear}
        </Text>
        <TouchableOpacityBox
          accessibilityLabel="Próximo ano"
          accessibilityRole="button"
          alignItems="center"
          backgroundColor="surfaceMuted"
          borderRadius="s50"
          height={theme.spacing.s40}
          justifyContent="center"
          onPress={() => setYear(selectedYear + 1)}
          width={theme.spacing.s40}
        >
          <Icon
            color="textPrimary"
            icon="ChevronRight"
            size={20}
            strokeWidth={ICON_STROKE}
          />
        </TouchableOpacityBox>
      </Box>

      <Box flexDirection="row" flexWrap="wrap" gap="s8" justifyContent="center">
        {MONTH_LABELS.map((label, index) => {
          const selected = index === selectedMonth;
          return (
            <TouchableOpacityBox
              key={label}
              accessibilityRole="button"
              alignItems="center"
              backgroundColor={selected ? "midnight" : "surfaceMuted"}
              borderRadius="s50"
              onPress={() => setMonth(index)}
              paddingHorizontal="s14"
              paddingVertical="s10"
            >
              <Text
                color={selected ? "white" : "textSecondary"}
                fontWeight="semibold"
                preset="body_12/14"
                style={{ textTransform: "capitalize" }}
              >
                {label.slice(0, 3)}
              </Text>
            </TouchableOpacityBox>
          );
        })}
      </Box>
    </Box>
  );
}

function SegmentToggle({
  leftLabel,
  rightLabel,
  value,
  onChange,
  activeColor = "primary",
}: {
  leftLabel: string;
  rightLabel: string;
  value: boolean;
  onChange: (next: boolean) => void;
  activeColor?: "primary" | "success" | "midnight";
}) {
  return (
    <Box
      backgroundColor="surfaceMuted"
      borderRadius="s50"
      flexDirection="row"
      padding="s4"
    >
      <TouchableOpacityBox
        alignItems="center"
        backgroundColor={value ? activeColor : "transparent"}
        borderRadius="s50"
        flex={1}
        onPress={() => onChange(true)}
        paddingVertical="s10"
      >
        <Text
          color={value ? "white" : "textSecondary"}
          fontWeight="semibold"
          preset="body_14/20"
        >
          {leftLabel}
        </Text>
      </TouchableOpacityBox>
      <TouchableOpacityBox
        alignItems="center"
        backgroundColor={!value ? activeColor : "transparent"}
        borderRadius="s50"
        flex={1}
        onPress={() => onChange(false)}
        paddingVertical="s10"
      >
        <Text
          color={!value ? "white" : "textSecondary"}
          fontWeight="semibold"
          preset="body_14/20"
        >
          {rightLabel}
        </Text>
      </TouchableOpacityBox>
    </Box>
  );
}

function FieldLabel({ children }: { children: string }) {
  return (
    <Text color="textSecondary" fontWeight="semibold" preset="body_12/14">
      {children}
    </Text>
  );
}

function RegisterValueSheetModal({
  title,
  bottomInset,
  isMutating,
  onClose,
  onConfirm,
}: {
  title: string;
  bottomInset: number;
  isMutating: boolean;
  onClose: () => void;
  onConfirm: (amount: number) => void;
}) {
  const [registerDigits, setRegisterDigits] = useState("");
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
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
  }, []);

  const handleConfirm = () => {
    const amount = currencyDigitsToNumber(registerDigits);
    if (amount <= 0) {
      Alert.alert("Valor inválido", "Informe o valor da conta.");
      return;
    }
    onConfirm(amount);
  };

  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      transparent
      visible
    >
      <Box flex={1} justifyContent="flex-end">
        <Pressable
          onPress={onClose}
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            backgroundColor: "rgba(9, 34, 56, 0.4)",
          }}
        />
        <Box
          backgroundColor="surface"
          borderTopLeftRadius="s28"
          borderTopRightRadius="s28"
          gap="s16"
          paddingHorizontal="s20"
          paddingTop="s20"
          style={{
            marginBottom: keyboardHeight,
            paddingBottom: Math.max(bottomInset, theme.spacing.s20),
          }}
        >
          <Box
            alignItems="center"
            flexDirection="row"
            justifyContent="space-between"
          >
            <Text color="textPrimary" fontWeight="bold" preset="headline_20/25">
              Registrar valor
            </Text>
            <TouchableOpacityBox
              accessibilityLabel="Fechar"
              accessibilityRole="button"
              hitSlop={8}
              onPress={onClose}
              padding="s4"
            >
              <Icon
                color="textSecondary"
                icon="X"
                size={20}
                strokeWidth={ICON_STROKE}
              />
            </TouchableOpacityBox>
          </Box>
          <Text color="textSecondary" fontWeight="regular" preset="body_14/20">
            {title}
          </Text>
          <Box alignItems="center" flexDirection="row" gap="s8">
            <Box flex={1}>
              <TextInput
                autoFocus
                keyboardType="decimal-pad"
                onChangeText={(value) =>
                  setRegisterDigits(extractCurrencyDigits(value))
                }
                placeholder="R$ 0,00"
                placeholderTextColor={theme.colors.neutral__06}
                style={inputStyle}
                value={
                  registerDigits
                    ? formatCurrencyFromDigits(registerDigits)
                    : ""
                }
              />
            </Box>
            <TouchableOpacityBox
              accessibilityRole="button"
              alignItems="center"
              backgroundColor="success"
              borderRadius="s16"
              disabled={isMutating}
              height={theme.spacing.s56}
              justifyContent="center"
              onPress={handleConfirm}
              paddingHorizontal="s20"
            >
              <Text color="white" fontWeight="bold" preset="body_14/20">
                {isMutating ? "..." : "OK"}
              </Text>
            </TouchableOpacityBox>
          </Box>
        </Box>
      </Box>
    </Modal>
  );
}

type PickerMode = "dueDay" | "endMonth" | null;

export function ContaForm() {
  const navigation = useNavigation<TAppStackNavigationProp>();
  const route = useRoute<AppRouteProp<"createConta" | "editConta">>();
  const insets = useSafeAreaInsets();
  const mode = route.name === "editConta" ? "edit" : "create";
  const editId =
    mode === "edit" && route.params && "id" in route.params
      ? route.params.id
      : undefined;

  const {
    getById,
    createConta,
    updateConta,
    removeConta,
    completeOne,
    isLoading,
    isMutating,
  } = useContas({
    autoLoad: mode === "edit" && contasStore.getState().items.length === 0,
  });
  const { defaultTags, customTags } = useTags();

  const initial = editId ? getById(editId) : null;

  const categoryOptions = useMemo(() => {
    const defaults = DEFAULT_TAGS.map((tag) => tag.name);
    const extras = [...defaultTags.map((tag) => tag.name), ...customTags];
    return [...new Set([...defaults, ...extras])];
  }, [customTags, defaultTags]);

  const [title, setTitle] = useState("");
  const [amountType, setAmountType] = useState<AmountType>("FIXED");
  const [amountDigits, setAmountDigits] = useState("");
  const [dueDay, setDueDay] = useState(1);
  const [repeatEveryMonth, setRepeatEveryMonth] = useState(true);
  const [selectedMonths, setSelectedMonths] = useState<string[]>([]);
  const [hasEndMonth, setHasEndMonth] = useState(false);
  const [endMonth, setEndMonth] = useState(() => new Date());
  const [transactionType, setTransactionType] =
    useState<TransactionType>("EXPENSE");
  const [tag, setTag] = useState("Outros");
  const [errorMessage, setErrorMessage] = useState("");
  const [pickerMode, setPickerMode] = useState<PickerMode>(null);
  const [draftPickerDate, setDraftPickerDate] = useState(() => new Date());
  const [registerVisible, setRegisterVisible] = useState(false);
  const [registeredEntryId, setRegisteredEntryId] = useState<string | null>(
    null,
  );
  const hydratedKeyRef = useRef<string | null>(null);

  const isRegistered = Boolean(
    registeredEntryId || (mode === "edit" && initial?.paidThisMonth),
  );

  useEffect(() => {
    const key = mode === "edit" ? `edit:${editId ?? ""}` : "create";

    if (mode === "edit") {
      if (!initial) {
        return;
      }
      if (hydratedKeyRef.current === key) {
        return;
      }
      hydratedKeyRef.current = key;

      setTitle(initial.title);
      setAmountType(initial.amountType);
      setAmountDigits(
        initial.amount !== undefined
          ? String(Math.round(initial.amount * 100))
          : "",
      );
      setDueDay(initial.dueDay);
      setRepeatEveryMonth(initial.recurrenceType === "EVERY_MONTH");
      setSelectedMonths(
        initial.recurrenceType === "SELECTED_MONTHS"
          ? (initial.repeatMonths ?? []).map((month) => month.toUpperCase())
          : [],
      );
      setHasEndMonth(Boolean(initial.endDate));
      if (initial.endDate) {
        const [year, month] = initial.endDate.split("-").map(Number);
        setEndMonth(new Date(year, (month ?? 1) - 1, 1));
      } else {
        setEndMonth(new Date());
      }
      setTransactionType(initial.transactionType ?? "EXPENSE");
      setTag(initial.tag || "Outros");
      setErrorMessage("");
      setPickerMode(null);
      setRegisteredEntryId(null);
      return;
    }

    if (hydratedKeyRef.current === key) {
      return;
    }
    hydratedKeyRef.current = key;

    setTitle("");
    setAmountType("FIXED");
    setAmountDigits("");
    setDueDay(1);
    setRepeatEveryMonth(true);
    setSelectedMonths([]);
    setHasEndMonth(false);
    setEndMonth(new Date());
    setTransactionType("EXPENSE");
    setTag(DEFAULT_TAGS[0]?.name ?? "Outros");
    setErrorMessage("");
    setPickerMode(null);
    setRegisteredEntryId(null);
    // `initial?.id` cobre load assíncrono sem depender do objeto inteiro (evita loop).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId, mode, initial?.id]);

  const dueDayDate = useMemo(() => {
    const now = new Date();
    const lastDay = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      0,
    ).getDate();
    const day = Math.min(Math.max(dueDay, 1), lastDay);
    return new Date(now.getFullYear(), now.getMonth(), day);
  }, [dueDay]);

  const openDueDayPicker = () => {
    setDraftPickerDate(dueDayDate);
    setPickerMode("dueDay");
  };

  const openEndMonthPicker = () => {
    setDraftPickerDate(endMonth);
    setPickerMode("endMonth");
  };

  const closePicker = () => {
    setPickerMode(null);
  };

  const confirmPicker = () => {
    if (pickerMode === "dueDay") {
      setDueDay(draftPickerDate.getDate());
    } else if (pickerMode === "endMonth") {
      setEndMonth(draftPickerDate);
      setHasEndMonth(true);
    }
    setPickerMode(null);
  };

  const pickerTitle =
    pickerMode === "endMonth" ? "Mês de encerramento" : "Dia de Vencimento";

  const endMonthLabel = hasEndMonth
    ? END_MONTH_FORMATTER.format(endMonth)
    : "Sem data de encerramento";

  const buildPayload = (): CreateRecurringInput | null => {
    const nextTitle = title.trim();
    const amount =
      amountType === "FIXED" ? currencyDigitsToNumber(amountDigits) : null;

    if (!nextTitle) {
      setErrorMessage("Informe o nome da conta.");
      return null;
    }

    if (amountType === "FIXED" && (!amount || amount <= 0)) {
      setErrorMessage("Informe um valor fixo válido.");
      return null;
    }

    if (!repeatEveryMonth && selectedMonths.length === 0) {
      setErrorMessage("Selecione pelo menos um mês.");
      return null;
    }

    const startDate = initial?.startDate ?? toYearMonth();
    const referenceYear =
      Number(startDate.slice(0, 4)) || new Date().getFullYear();

    let resolvedEndDate: string | undefined;
    let resolvedStartDate = startDate;
    let repeatMonths: string[] | undefined;

    if (repeatEveryMonth) {
      resolvedEndDate = hasEndMonth ? toYearMonth(endMonth) : undefined;
      repeatMonths = undefined;
    } else {
      const orderedIndexes = MONTH_API_NAMES.map((name, index) =>
        selectedMonths.includes(name) ? index : -1,
      ).filter((index) => index >= 0);
      const firstIndex = orderedIndexes[0] ?? 0;
      const lastIndex = orderedIndexes[orderedIndexes.length - 1] ?? firstIndex;
      resolvedStartDate = `${referenceYear}-${String(firstIndex + 1).padStart(2, "0")}`;
      resolvedEndDate = `${referenceYear}-${String(lastIndex + 1).padStart(2, "0")}`;
      repeatMonths = orderedIndexes.map((index) => MONTH_API_NAMES[index]);
    }

    return {
      title: nextTitle,
      amountType,
      amount,
      transactionType,
      dueDay,
      recurrenceType: repeatEveryMonth ? "EVERY_MONTH" : "SELECTED_MONTHS",
      repeatMonths,
      tag: tag.trim() || "Outros",
      startDate: resolvedStartDate,
      endDate: resolvedEndDate,
    };
  };

  const handleSave = async () => {
    const payload = buildPayload();
    if (!payload) {
      return;
    }

    try {
      if (mode === "edit" && editId) {
        await updateConta({
          id: editId,
          ...payload,
          endDate: payload.endDate ?? null,
        });
      } else {
        await createConta(payload);
      }
      navigation.goBack();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Não foi possível salvar.",
      );
    }
  };

  const handleDelete = () => {
    if (!editId) {
      return;
    }

    Alert.alert("Excluir conta", `Remover "${title || "esta conta"}"?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Excluir",
        style: "destructive",
        onPress: () => {
          void removeConta(editId).then(() => navigation.goBack());
        },
      },
    ]);
  };

  const handleAndroidPickerChange = (
    event: DateTimePickerEvent,
    date?: Date,
  ) => {
    setPickerMode(null);
    if (event.type === "dismissed" || !date) {
      return;
    }
    setDueDay(date.getDate());
  };

  const handleIosDraftChange = (_event: DateTimePickerEvent, date?: Date) => {
    if (!date) {
      return;
    }
    setDraftPickerDate(date);
  };

  const registerPayment = async (amount?: number) => {
    if (!editId) {
      return;
    }
    try {
      const result = await completeOne(editId, amount);
      setRegisterVisible(false);
      setRegisteredEntryId(result.entryId ?? result.recurringId);
      Keyboard.dismiss();
    } catch {
      /* erro no hook */
    }
  };

  const handleRegisterPress = () => {
    if (!editId || isRegistered) {
      return;
    }

    Keyboard.dismiss();

    if (amountType === "VARIABLE") {
      setRegisterVisible(true);
      return;
    }

    const amount = currencyDigitsToNumber(amountDigits);
    if (amount <= 0) {
      Alert.alert(
        "Valor inválido",
        "Informe um valor fixo válido antes de registrar.",
      );
      return;
    }
    void registerPayment(amount);
  };

  const handleViewExpense = () => {
    if (!editId) {
      return;
    }

    entryHighlightStore.getState().requestHighlight({
      entryId: registeredEntryId ?? undefined,
      recurringId: editId,
    });
    tabPageStore.getState().requestPage("gastos");
    navigation.goBack();
  };

  const actionButtons =
    mode === "create" ? (
      <Button
        disabled={isMutating}
        onPress={() => {
          void handleSave();
        }}
        title={isMutating ? "Salvando..." : "Salvar"}
      />
    ) : (
      <Box alignItems="center" flexDirection="row" gap="s8">
        <Box flex={1}>
          <Button
            disabled={isMutating}
            onPress={() => {
              void handleSave();
            }}
            title={isMutating ? "Salvando..." : "Salvar"}
          />
        </Box>

        {isRegistered ? (
          <TouchableOpacityBox
            accessibilityRole="button"
            alignItems="center"
            backgroundColor="surface"
            borderRadius="s16"
            flexDirection="row"
            gap="s6"
            height={theme.spacing.s56}
            justifyContent="center"
            onPress={handleViewExpense}
            paddingHorizontal="s16"
            style={fieldBorderStyle}
          >
            <Icon
              color="textSecondary"
              icon="Eye"
              size={16}
              strokeWidth={ICON_STROKE}
            />
            <Text
              color="textSecondary"
              fontWeight="semibold"
              preset="body_14/20"
            >
              Ver gasto
            </Text>
          </TouchableOpacityBox>
        ) : (
          <TouchableOpacityBox
            accessibilityRole="button"
            alignItems="center"
            borderRadius="s16"
            flexDirection="row"
            gap="s6"
            height={theme.spacing.s56}
            justifyContent="center"
            onPress={handleRegisterPress}
            paddingHorizontal="s16"
            style={{
              borderColor: theme.colors.success,
              borderWidth: 1.5,
            }}
          >
            <Icon
              color="success"
              icon="Plus"
              size={16}
              strokeWidth={ICON_STROKE}
            />
            <Text color="success" fontWeight="semibold" preset="body_14/20">
              Registrar
            </Text>
          </TouchableOpacityBox>
        )}
      </Box>
    );

  const headerBar = (
    <Box paddingHorizontal="s24" paddingTop="s8" width="100%">
      <Box
        alignItems="center"
        flexDirection="row"
        justifyContent="space-between"
      >
        <TouchableOpacityBox
          accessibilityLabel="Voltar"
          accessibilityRole="button"
          alignItems="center"
          disabled={isMutating}
          flexDirection="row"
          gap="s4"
          onPress={() => navigation.goBack()}
          paddingVertical="s8"
        >
          <Icon
            color="textSecondary"
            icon="ChevronLeft"
            size={theme.spacing.s24}
            strokeWidth={ICON_STROKE}
          />
          <Text color="textSecondary" fontWeight="medium" preset="body_14/20">
            Voltar
          </Text>
        </TouchableOpacityBox>

        {mode === "edit" ? (
          <TouchableOpacityBox
            accessibilityLabel="Excluir conta"
            accessibilityRole="button"
            disabled={isMutating}
            hitSlop={8}
            onPress={handleDelete}
            paddingVertical="s8"
          >
            <Text color="error" fontWeight="semibold" preset="body_14/20">
              Excluir
            </Text>
          </TouchableOpacityBox>
        ) : null}
      </Box>
    </Box>
  );

  if (mode === "edit" && !initial) {
    return (
      <ScreenBackground variant="light">
        {headerBar}
        <Box flex={1} justifyContent="center" paddingHorizontal="s24">
          {isLoading ? (
            <Box gap="s16">
              {[0, 1, 2, 3].map((index) => (
                <Box
                  backgroundColor="surfaceMuted"
                  borderRadius="s16"
                  height={theme.spacing.s56}
                  key={`conta-form-skeleton-${index}`}
                  opacity={0.8}
                />
              ))}
            </Box>
          ) : (
            <Text
              color="textSecondary"
              fontWeight="regular"
              preset="body_14/20"
            >
              Conta não encontrada.
            </Text>
          )}
        </Box>
      </ScreenBackground>
    );
  }

  return (
    <ScreenBackground variant="light">
      {headerBar}

      <KeyboardScreen testID="conta-form-keyboard-screen">
        <Box
          gap="s16"
          paddingBottom="s32"
          paddingHorizontal="s24"
          paddingTop="s16"
        >
          <Text color="textPrimary" fontWeight="bold" preset="headline_24/32">
            {mode === "edit" ? "Editar conta" : "Nova conta"}
          </Text>

          <Box gap="s8">
            <FieldLabel>NOME</FieldLabel>
            <TextInput
              onChangeText={setTitle}
              placeholder="Ex: Aluguel, Netflix, Luz..."
              placeholderTextColor={theme.colors.neutral__06}
              style={inputStyle}
              value={title}
            />
          </Box>

          <Box gap="s8">
            <FieldLabel>TIPO</FieldLabel>
            <Box
              backgroundColor="surfaceMuted"
              borderRadius="s50"
              flexDirection="row"
              padding="s4"
            >
              {(
                [
                  { id: "FIXED" as const, label: "Valor fixo" },
                  { id: "VARIABLE" as const, label: "Valor variável" },
                ] as const
              ).map((option) => {
                const selected = amountType === option.id;
                return (
                  <TouchableOpacityBox
                    key={option.id}
                    alignItems="center"
                    backgroundColor={selected ? "midnight" : "transparent"}
                    borderRadius="s50"
                    flex={1}
                    onPress={() => setAmountType(option.id)}
                    paddingVertical="s10"
                  >
                    <Text
                      color={selected ? "white" : "textSecondary"}
                      fontWeight="semibold"
                      preset="body_14/20"
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacityBox>
                );
              })}
            </Box>
          </Box>

          {amountType === "FIXED" ? (
            <Box gap="s8">
              <FieldLabel>VALOR (R$)</FieldLabel>
              <TextInput
                keyboardType="decimal-pad"
                onChangeText={(value) =>
                  setAmountDigits(extractCurrencyDigits(value))
                }
                placeholder="0,00"
                placeholderTextColor={theme.colors.neutral__06}
                style={inputStyle}
                value={
                  amountDigits ? formatCurrencyFromDigits(amountDigits) : ""
                }
              />
            </Box>
          ) : null}

          <Box gap="s8">
            <FieldLabel>{`DIA DE VENCIMENTO — DIA ${dueDay}`}</FieldLabel>
            <TouchableOpacityBox
              accessibilityRole="button"
              alignItems="center"
              backgroundColor="surface"
              borderRadius="s16"
              flexDirection="row"
              justifyContent="space-between"
              onPress={openDueDayPicker}
              paddingHorizontal="s16"
              paddingVertical="s14"
              style={fieldBorderStyle}
            >
              <Text color="textPrimary" fontWeight="medium" preset="body_14/20">
                Dia {dueDay}
              </Text>
              <Icon
                color="neutral__06"
                icon="Calendar"
                size={18}
                strokeWidth={ICON_STROKE}
              />
            </TouchableOpacityBox>
          </Box>

          <Box gap="s8">
            <Text color="textPrimary" fontWeight="semibold" preset="body_14/20">
              Repetir todo mês
            </Text>
            <Text
              color="textSecondary"
              fontWeight="regular"
              preset="body_12/14"
            >
              Cobrado em todos os meses
            </Text>
            <SegmentToggle
              activeColor="success"
              leftLabel="Sim"
              onChange={(next) => {
                setRepeatEveryMonth(next);
                if (next) {
                  setSelectedMonths([]);
                } else if (selectedMonths.length === 0) {
                  const currentMonth = new Date().getMonth();
                  setSelectedMonths([MONTH_API_NAMES[currentMonth]]);
                }
              }}
              rightLabel="Não"
              value={repeatEveryMonth}
            />
          </Box>

          {!repeatEveryMonth ? (
            <Box gap="s8">
              <FieldLabel>MESES SELECIONADOS</FieldLabel>
              <Box flexDirection="row" flexWrap="wrap" gap="s8">
                {MONTH_API_NAMES.map((monthName, index) => {
                  const selected = selectedMonths.includes(monthName);
                  return (
                    <TouchableOpacityBox
                      key={monthName}
                      accessibilityRole="button"
                      alignItems="center"
                      backgroundColor={selected ? "primary" : "surface"}
                      borderRadius="s12"
                      justifyContent="center"
                      onPress={() => {
                        setSelectedMonths((current) =>
                          current.includes(monthName)
                            ? current.filter((item) => item !== monthName)
                            : [...current, monthName],
                        );
                        setErrorMessage("");
                      }}
                      paddingHorizontal="s12"
                      paddingVertical="s10"
                      style={
                        selected
                          ? undefined
                          : {
                              borderColor: theme.colors.border,
                              borderWidth: 1,
                              minWidth: theme.spacing.s56,
                            }
                      }
                    >
                      <Text
                        color={selected ? "white" : "textPrimary"}
                        fontWeight="semibold"
                        preset="body_12/14"
                      >
                        {MONTH_SHORT_LABELS[index]}
                      </Text>
                    </TouchableOpacityBox>
                  );
                })}
              </Box>
            </Box>
          ) : (
            <Box gap="s8">
              <Text
                color="textPrimary"
                fontWeight="semibold"
                preset="body_14/20"
              >
                Mês de encerramento
              </Text>
              <Text
                color="textSecondary"
                fontWeight="regular"
                preset="body_12/14"
              >
                {endMonthLabel}
              </Text>
              <SegmentToggle
                activeColor="success"
                leftLabel="Sim"
                onChange={(next) => {
                  setHasEndMonth(next);
                  if (next) {
                    openEndMonthPicker();
                  }
                }}
                rightLabel="Não"
                value={hasEndMonth}
              />
              {hasEndMonth ? (
                <TouchableOpacityBox
                  accessibilityRole="button"
                  alignItems="center"
                  backgroundColor="surface"
                  borderRadius="s16"
                  flexDirection="row"
                  justifyContent="space-between"
                  onPress={openEndMonthPicker}
                  paddingHorizontal="s16"
                  paddingVertical="s14"
                  style={fieldBorderStyle}
                >
                  <Text
                    color="textPrimary"
                    fontWeight="medium"
                    preset="body_14/20"
                    style={{ textTransform: "capitalize" }}
                  >
                    {endMonthLabel}
                  </Text>
                  <Icon
                    color="neutral__06"
                    icon="Calendar"
                    size={18}
                    strokeWidth={ICON_STROKE}
                  />
                </TouchableOpacityBox>
              ) : null}
            </Box>
          )}

          <Box gap="s8">
            <FieldLabel>TIPO DE TRANSFERÊNCIA</FieldLabel>
            <SegmentToggle
              activeColor="midnight"
              leftLabel="Entrada"
              onChange={(isIncome) => {
                setTransactionType(isIncome ? "INCOME" : "EXPENSE");
                setErrorMessage("");
              }}
              rightLabel="Saída"
              value={transactionType === "INCOME"}
            />
          </Box>

          <Box gap="s8" paddingBottom="s8">
            <FieldLabel>CATEGORIA</FieldLabel>
            <Box flexDirection="row" flexWrap="wrap" gap="s8">
              {categoryOptions.map((option) => {
                const selected = tag === option;
                return (
                  <TouchableOpacityBox
                    key={option}
                    backgroundColor={selected ? "primary" : "surface"}
                    borderRadius="s50"
                    onPress={() => setTag(option)}
                    paddingHorizontal="s14"
                    paddingVertical="s10"
                    style={
                      selected
                        ? undefined
                        : {
                            borderColor: theme.colors.border,
                            borderWidth: 1,
                          }
                    }
                  >
                    <Text
                      color={selected ? "white" : "textSecondary"}
                      fontWeight="medium"
                      preset="body_12/14"
                    >
                      {option}
                    </Text>
                  </TouchableOpacityBox>
                );
              })}
            </Box>
          </Box>

          {errorMessage ? (
            <Text color="error" fontWeight="medium" preset="body_12/14">
              {errorMessage}
            </Text>
          ) : null}

          <Box marginTop="s8">{actionButtons}</Box>
        </Box>
      </KeyboardScreen>

      {Platform.OS === "android" && pickerMode === "dueDay" ? (
        <DateTimePicker
          display="default"
          locale="pt-BR"
          mode="date"
          onChange={handleAndroidPickerChange}
          value={dueDayDate}
        />
      ) : null}

      {pickerMode === "endMonth" ||
      (Platform.OS === "ios" && pickerMode === "dueDay") ? (
        <Modal
          animationType="fade"
          onRequestClose={closePicker}
          transparent
          visible
        >
          <Box flex={1} justifyContent="flex-end">
            <Pressable
              onPress={closePicker}
              style={{
                position: "absolute",
                top: 0,
                right: 0,
                bottom: 0,
                left: 0,
                backgroundColor: "rgba(9, 34, 56, 0.4)",
              }}
            />
            <Box
              backgroundColor="surface"
              borderTopLeftRadius="s28"
              borderTopRightRadius="s28"
              paddingBottom="s24"
            >
              <Box
                alignItems="center"
                flexDirection="row"
                justifyContent="space-between"
                paddingBottom="s8"
                paddingHorizontal="s16"
                paddingTop="s12"
              >
                <Text
                  color="textPrimary"
                  fontWeight="semibold"
                  preset="body_14/20"
                  style={{ flex: 1, paddingRight: theme.spacing.s12 }}
                >
                  {pickerTitle}
                </Text>
                <TouchableOpacityBox hitSlop={8} onPress={confirmPicker}>
                  <Text color="primary" fontWeight="semibold" preset="body_14/20">
                    OK
                  </Text>
                </TouchableOpacityBox>
              </Box>
              {pickerMode === "endMonth" ? (
                <MonthYearSelector
                  onChange={setDraftPickerDate}
                  value={draftPickerDate}
                />
              ) : (
                <DateTimePicker
                  display="spinner"
                  locale="pt-BR"
                  mode="date"
                  onChange={handleIosDraftChange}
                  style={{ height: NATIVE_PICKER_HEIGHT }}
                  themeVariant="light"
                  value={draftPickerDate}
                />
              )}
            </Box>
          </Box>
        </Modal>
      ) : null}

      {registerVisible ? (
        <RegisterValueSheetModal
          bottomInset={insets.bottom}
          isMutating={isMutating}
          onClose={() => {
            Keyboard.dismiss();
            setRegisterVisible(false);
          }}
          onConfirm={(amount) => {
            void registerPayment(amount);
          }}
          title={title}
        />
      ) : null}
    </ScreenBackground>
  );
}
