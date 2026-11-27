import { useNavigation } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import {
	ActivityIndicator,
	Modal,
	Pressable,
	ScrollView,
	StyleSheet,
	TextInput,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Icon } from "@components/Icon";
import { Text } from "@components/Text";
import { useFinances } from "@hooks/useFinances";
import type { TAppStackNavigationProp } from "@routes/types";
import { theme } from "@theme/theme";

const ICON_STROKE = 2;

type FinancesProps = {
	/** Quando true (tab), omite botão voltar. */
	embedded?: boolean;
};

export function Finances({ embedded = false }: FinancesProps) {
	const navigation = useNavigation<TAppStackNavigationProp>();
	const insets = useSafeAreaInsets();
	const {
		isLoading,
		isSaving,
		errorMessage,
		balanceLabel,
		salaryLabel,
		editingField,
		draftDisplay,
		openEdit,
		closeEdit,
		setDraft,
		saveEdit,
	} = useFinances();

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
						showsVerticalScrollIndicator={false}
					>
						<TouchableOpacityBox
							accessibilityRole="button"
							backgroundColor="success"
							borderRadius="s20"
							gap="s8"
							onPress={() => openEdit("balance")}
							padding="s20"
						>
							<Text color="whiteMuted" fontWeight="semibold" preset="body_12/14">
								SALDO DISPONÍVEL
							</Text>
							<Text color="white" fontWeight="bold" preset="headline_24/32">
								{balanceLabel}
							</Text>
							<Text color="whiteMuted" fontWeight="regular" preset="body_12/14">
								Toque para editar
							</Text>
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
									color="textPrimary"
									fontWeight="bold"
									preset="headline_18/24"
									numberOfLines={1}
									adjustsFontSizeToFit
									minimumFontScale={0.75}
								>
									{salaryLabel}
								</Text>
								<Text
									color="textSecondary"
									fontWeight="regular"
									preset="body_12/14"
								>
									por mês · toque para editar
								</Text>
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
									opacity: 0.72,
								}}
							>
								<Text
									color="textSecondary"
									fontWeight="semibold"
									preset="body_12/14"
								>
									CONTAS FIXAS
								</Text>
								<Text
									color="textPrimary"
									fontWeight="bold"
									preset="headline_18/24"
								>
									—
								</Text>
								<Text
									color="textSecondary"
									fontWeight="regular"
									preset="body_12/14"
								>
									por mês · em breve
								</Text>
							</Box>
						</Box>

						<Box
							alignItems="center"
							flexDirection="row"
							justifyContent="space-between"
							marginTop="s8"
						>
							<Text color="textPrimary" fontWeight="bold" preset="headline_20/25">
								Metas
							</Text>
							<Box
								backgroundColor="success"
								borderRadius="s50"
								opacity={0.55}
								paddingHorizontal="s12"
								paddingVertical="s8"
							>
								<Text color="white" fontWeight="semibold" preset="body_12/14">
									+ Nova meta
								</Text>
							</Box>
						</Box>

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
							<Text color="textPrimary" fontWeight="semibold" preset="body_14/20">
								Nenhuma meta definida
							</Text>
							<Text color="textSecondary" fontWeight="regular" preset="body_12/14">
								Em progresso
							</Text>
						</Box>

						<Text
							color="textPrimary"
							fontWeight="bold"
							marginTop="s8"
							preset="headline_20/25"
						>
							Próximos meses
						</Text>
						<Box
							backgroundColor="surface"
							borderRadius="s20"
							padding="s20"
							style={{
								borderColor: theme.colors.border,
								borderWidth: 1,
							}}
						>
							<Text color="textSecondary" fontWeight="regular" preset="body_14/20">
								Projeção mensal em breve.
							</Text>
						</Box>

						{errorMessage ? (
							<Text color="error" fontWeight="medium" preset="body_12/14">
								{errorMessage}
							</Text>
						) : null}
					</ScrollView>
				)}
			</Box>

			<Modal
				animationType="fade"
				onRequestClose={closeEdit}
				transparent
				visible={Boolean(editingField)}
			>
				<Pressable onPress={closeEdit} style={styles.overlay}>
					<Pressable onPress={() => undefined} style={styles.sheet}>
						<Text color="textPrimary" fontWeight="bold" preset="headline_20/25">
							{editingField === "salary" ? "Salário líquido" : "Saldo disponível"}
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
								<Text color="textPrimary" fontWeight="semibold" preset="body_14/20">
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
		fontSize: 20,
		marginTop: theme.spacing.s8,
		paddingHorizontal: theme.spacing.s16,
		paddingVertical: theme.spacing.s14,
	},
});
