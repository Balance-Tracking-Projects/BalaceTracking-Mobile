import { StatusBar } from "expo-status-bar";
import { useNavigation } from "@react-navigation/native";
import type { ReactNode } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Icon, type IconName } from "@components/Icon";
import { KeyboardScreen } from "@components/KeyboardScreen";
import { Text } from "@components/Text";
import { useAccount } from "@hooks/useAccount";
import { useTags } from "@hooks/useTags";
import type { TAppTabCompositeNavigationProp } from "@routes/types";
import { theme } from "@theme/theme";

import { CategoriesSection } from "./components/CategoriesSection";
import {
	UserHeaderSkeleton,
	UserScreenSkeleton,
} from "./components/UserScreenSkeleton";

const CONTENT_TOP_RADIUS = "s32" as const;
const CONTENT_TOP_RADIUS_PX = theme.borderRadii.s32;
const AVATAR_SIZE = theme.spacing.s64;
const ROW_ICON_SIZE = theme.spacing.s16;
const TAB_BAR_CLEARANCE = theme.spacing.s100;
const ICON_STROKE_WIDTH = 2;

type SettingsRowProps = {
	label: string;
	value?: string;
	showDivider?: boolean;
	trailing?: "edit" | "chevron" | "none";
};

function SettingsRow({
	label,
	value,
	showDivider = false,
	trailing = "none",
}: SettingsRowProps) {
	const trailingIcon: IconName | undefined =
		trailing === "edit"
			? "SquarePen"
			: trailing === "chevron"
				? "ChevronDown"
				: undefined;

	return (
		<>
			<Box
				alignItems="center"
				flexDirection="row"
				justifyContent="space-between"
				paddingHorizontal="s16"
				paddingVertical="s14"
			>
				<Box flex={1} paddingRight="s12">
					<Text color="textSecondary" fontWeight="medium" preset="body_12/14">
						{label}
					</Text>
					{value ? (
						<Text
							color="textPrimary"
							fontWeight="semibold"
							marginTop="s2"
							preset="body_14/20"
						>
							{value}
						</Text>
					) : null}
				</Box>

				{trailingIcon ? (
					<Icon
						color="neutral__06"
						icon={trailingIcon}
						size={ROW_ICON_SIZE}
						strokeWidth={ICON_STROKE_WIDTH}
					/>
				) : null}
			</Box>
			{showDivider ? (
				<Box backgroundColor="border" height={1} marginHorizontal="s16" />
			) : null}
		</>
	);
}

type SettingsSectionProps = {
	title: string;
	children: ReactNode;
};

function SettingsSection({ title, children }: SettingsSectionProps) {
	return (
		<Box gap="s8">
			<Text
				color="neutral__07"
				fontWeight="semibold"
				paddingHorizontal="s4"
				preset="body_12/14"
			>
				{title}
			</Text>
			<Box
				backgroundColor="surface"
				borderColor="border"
				borderRadius="s16"
				borderWidth={1}
				overflow="hidden"
			>
				{children}
			</Box>
		</Box>
	);
}

export function User() {
	const navigation = useNavigation<TAppTabCompositeNavigationProp>();
	const insets = useSafeAreaInsets();
	const {
		displayName,
		initials,
		summaryLabel,
		currencyLabel,
		monthlyBudgetLabel,
		accountBalanceLabel,
		version,
		entriesCount,
		signOut,
	} = useAccount();
	const {
		defaultTags,
		customTags,
		isLoading: isTagsLoading,
		errorMessage: tagsErrorMessage,
	} = useTags();

	const isScreenLoading = isTagsLoading;

	return (
		<Box backgroundColor="primary" flex={1} style={{ paddingTop: insets.top }}>
			<StatusBar style="light" />

			<Box paddingBottom="s16" paddingHorizontal="s24" paddingTop="s8">
				<Text color="white" fontWeight="bold" preset="headline_24/32">
					Conta
				</Text>
			</Box>

			<Box alignItems="center" gap="s8" paddingBottom="s24" paddingHorizontal="s24">
				{isScreenLoading ? (
					<UserHeaderSkeleton />
				) : (
					<>
						<Box
							alignItems="center"
							backgroundColor="whiteSubtle"
							borderRadius="s50"
							height={AVATAR_SIZE}
							justifyContent="center"
							width={AVATAR_SIZE}
						>
							<Text color="white" fontWeight="bold" preset="headline_20/25">
								{initials}
							</Text>
						</Box>
						<Text color="whiteMuted" fontWeight="medium" preset="body_14/20">
							{summaryLabel}
						</Text>
					</>
				)}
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
				<KeyboardScreen testID="user-keyboard-screen">
					<Box
						gap="s20"
						paddingHorizontal="s20"
						paddingTop="s24"
						style={{
							paddingBottom: TAB_BAR_CLEARANCE + insets.bottom,
						}}
					>
						{isScreenLoading ? (
							<UserScreenSkeleton />
						) : (
							<>
								<SettingsSection title="Perfil">
									<SettingsRow
										label="Nome"
										showDivider
										trailing="edit"
										value={displayName}
									/>
									<SettingsRow
										label="Moeda"
										trailing="chevron"
										value={currencyLabel}
									/>
								</SettingsSection>

								<SettingsSection title="Finanças">
									<SettingsRow
										label="Orçamento mensal"
										showDivider
										trailing="edit"
										value={monthlyBudgetLabel}
									/>
									<SettingsRow
										label="Saldo em conta"
										trailing="edit"
										value={accountBalanceLabel}
									/>
								</SettingsSection>

								<CategoriesSection
									customTags={customTags}
									defaultTags={defaultTags}
									errorMessage={tagsErrorMessage}
									onManageCategories={() =>
										navigation.navigate("manageCategories")
									}
								/>

								<SettingsSection title="Sobre">
									<SettingsRow label="Versão" showDivider value={version} />
									<SettingsRow
										label="Lançamentos registrados"
										value={String(entriesCount)}
									/>
								</SettingsSection>

								<TouchableOpacityBox
									accessibilityLabel="Sair da conta"
									accessibilityRole="button"
									activeOpacity={0.85}
									alignItems="center"
									backgroundColor="surface"
									borderColor="border"
									borderRadius="s20"
									borderWidth={1}
									flexDirection="row"
									justifyContent="space-between"
									marginTop="s4"
									onPress={signOut}
									paddingHorizontal="s20"
									paddingVertical="s16"
									style={{
										shadowColor: theme.colors.black,
										shadowOffset: { width: 0, height: 2 },
										shadowOpacity: 0.06,
										shadowRadius: 6,
										elevation: 2,
									}}
								>
									<Text
										color="error"
										fontWeight="medium"
										preset="body_14/20"
									>
										Sair da conta
									</Text>
									<Icon
										color="error"
										icon="LogOut"
										size={ROW_ICON_SIZE}
										strokeWidth={ICON_STROKE_WIDTH}
									/>
								</TouchableOpacityBox>
							</>
						)}
					</Box>
				</KeyboardScreen>
			</Box>
		</Box>
	);
}
