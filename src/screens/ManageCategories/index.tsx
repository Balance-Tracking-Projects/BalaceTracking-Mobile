import { useCallback, useRef, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useNavigation } from "@react-navigation/native";
import Swipeable, {
	type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Button } from "@components/Button";
import { Icon } from "@components/Icon";
import { KeyboardScreen } from "@components/KeyboardScreen";
import { SkeletonBlock } from "@components/SkeletonBlock";
import { Text } from "@components/Text";
import { useTags } from "@hooks/useTags";
import type { TAppStackNavigationProp } from "@routes/types";
import { getTagColor } from "@utils/defaultTags";
import { theme } from "@theme/theme";

const CONTENT_TOP_RADIUS = "s32" as const;
const CONTENT_TOP_RADIUS_PX = theme.borderRadii.s32;
const BACK_ICON_SIZE = theme.spacing.s24;
const COLOR_DOT_SIZE = theme.spacing.s12;
const ICON_STROKE_WIDTH = 2;
const ROW_MIN_HEIGHT = theme.spacing.s56;
const SWIPE_ACTION_WIDTH = 70;

type OpenSwipeables = Record<string, boolean>;

function confirmDelete(tagName: string, onConfirm: () => void) {
	Alert.alert("Remover categoria", `Deseja remover "${tagName}"?`, [
		{ text: "Cancelar", style: "cancel" },
		{ text: "Remover", style: "destructive", onPress: onConfirm },
	]);
}

function TagsSkeleton() {
	return (
		<Box gap="s24">
			<Box gap="s12">
				<SkeletonBlock
					borderRadius={theme.borderRadii.s8}
					height={16}
					width="45%"
				/>
				<SkeletonBlock
					borderRadius={theme.borderRadii.s12}
					height={ROW_MIN_HEIGHT}
					width="100%"
				/>
				<SkeletonBlock
					borderRadius={theme.borderRadii.s12}
					height={ROW_MIN_HEIGHT}
					width="100%"
				/>
			</Box>
			<Box gap="s12">
				<SkeletonBlock
					borderRadius={theme.borderRadii.s8}
					height={16}
					width="30%"
				/>
				<SkeletonBlock
					borderRadius={theme.borderRadii.s12}
					height={ROW_MIN_HEIGHT}
					width="100%"
				/>
				<SkeletonBlock
					borderRadius={theme.borderRadii.s12}
					height={ROW_MIN_HEIGHT}
					width="100%"
				/>
			</Box>
		</Box>
	);
}

type TagSwipeRowProps = {
	label: string;
	color: string;
	disabled?: boolean;
	isOpen: boolean;
	onToggle: () => void;
	onDelete: () => void;
	onWillOpen: () => void;
	onWillClose: () => void;
	swipeableRef: (ref: SwipeableMethods | null) => void;
};

function TagSwipeRow({
	label,
	color,
	disabled,
	isOpen,
	onToggle,
	onDelete,
	onWillOpen,
	onWillClose,
	swipeableRef,
}: TagSwipeRowProps) {
	const renderRightActions = useCallback(
		() => (
			<Box flexDirection="row">
				<TouchableOpacityBox
					accessibilityLabel={`Remover ${label}`}
					accessibilityRole="button"
					alignItems="center"
					backgroundColor="surface"
					borderRadius="s12"
					disabled={disabled}
					gap="s8"
					justifyContent="center"
					marginLeft="s2"
					minHeight={ROW_MIN_HEIGHT}
					onPress={onDelete}
					opacity={disabled ? 0.5 : 1}
					paddingVertical="s10"
					width={SWIPE_ACTION_WIDTH}
				>
					<Icon
						color="error"
						icon="Trash"
						size={theme.spacing.s22}
						strokeWidth={ICON_STROKE_WIDTH}
					/>
					<Text color="error" fontWeight="medium" preset="button_12/12">
						Remover
					</Text>
				</TouchableOpacityBox>
			</Box>
		),
		[disabled, label, onDelete],
	);

	return (
		<Swipeable
			containerStyle={{ marginBottom: theme.spacing.s8 }}
			enabled={!disabled}
			friction={2}
			onSwipeableWillClose={onWillClose}
			onSwipeableWillOpen={onWillOpen}
			overshootRight={false}
			ref={swipeableRef}
			renderRightActions={renderRightActions}
			rightThreshold={40}
		>
			<TouchableOpacityBox
				alignItems="center"
				backgroundColor="surface"
				borderRadius="s12"
				disabled={disabled}
				flexDirection="row"
				gap="s12"
				justifyContent="center"
				minHeight={ROW_MIN_HEIGHT}
				onPress={onToggle}
				paddingHorizontal="s16"
				paddingVertical="s14"
			>
				<Box
					borderRadius="s50"
					height={COLOR_DOT_SIZE}
					style={{ backgroundColor: color }}
					width={COLOR_DOT_SIZE}
				/>
				<Text
					color="textPrimary"
					fontWeight="semibold"
					preset="body_14/20"
					style={{ flex: 1 }}
				>
					{label}
				</Text>
				<Icon
					color="neutral__06"
					icon={isOpen ? "ChevronLeft" : "ChevronRight"}
					size={theme.spacing.s18}
					strokeWidth={ICON_STROKE_WIDTH}
				/>
			</TouchableOpacityBox>
		</Swipeable>
	);
}

type TagSectionProps = {
	title: string;
	subtitle: string;
	tags: string[];
	allCategoryNames: string[];
	emptyTitle: string;
	emptySubtitle: string;
	isMutating: boolean;
	openSwipeables: OpenSwipeables;
	onToggle: (tagName: string) => void;
	onDelete: (tagName: string) => void;
	onWillOpen: (tagName: string) => void;
	onWillClose: (tagName: string) => void;
	swipeableRef: (tagName: string, ref: SwipeableMethods | null) => void;
};

function TagSection({
	title,
	subtitle,
	tags,
	allCategoryNames,
	emptyTitle,
	emptySubtitle,
	isMutating,
	openSwipeables,
	onToggle,
	onDelete,
	onWillOpen,
	onWillClose,
	swipeableRef,
}: TagSectionProps) {
	return (
		<Box gap="s12">
			<Box gap="s4">
				<Text color="textPrimary" fontWeight="bold" preset="body_14/20">
					{title}
				</Text>
				<Text color="textSecondary" fontWeight="regular" preset="body_12/14">
					{subtitle}
				</Text>
			</Box>

			{tags.length > 0 ? (
				<Box>
					{tags.map((tag) => (
						<TagSwipeRow
							key={tag}
							color={getTagColor(tag, allCategoryNames)}
							disabled={isMutating}
							isOpen={Boolean(openSwipeables[tag])}
							label={tag}
							onDelete={() => onDelete(tag)}
							onToggle={() => onToggle(tag)}
							onWillClose={() => onWillClose(tag)}
							onWillOpen={() => onWillOpen(tag)}
							swipeableRef={(ref) => swipeableRef(tag, ref)}
						/>
					))}
				</Box>
			) : (
				<Box
					alignItems="center"
					backgroundColor="surface"
					borderRadius="s16"
					gap="s8"
					paddingHorizontal="s20"
					paddingVertical="s28"
				>
					<Icon
						color="neutral__06"
						icon="Plus"
						size={theme.spacing.s24}
						strokeWidth={ICON_STROKE_WIDTH}
					/>
					<Text
						color="textSecondary"
						fontWeight="medium"
						preset="body_14/20"
						style={{ textAlign: "center" }}
					>
						{emptyTitle}
					</Text>
					<Text
						color="neutral__06"
						fontWeight="regular"
						preset="body_12/14"
						style={{ textAlign: "center" }}
					>
						{emptySubtitle}
					</Text>
				</Box>
			)}
		</Box>
	);
}

export function ManageCategories() {
	const navigation = useNavigation<TAppStackNavigationProp>();
	const insets = useSafeAreaInsets();
	const swipeableRefs = useRef<Record<string, SwipeableMethods | null>>({});
	const [openSwipeables, setOpenSwipeables] = useState<OpenSwipeables>({});
	const {
		defaultTags,
		customTags,
		isLoading,
		isMutating,
		errorMessage,
		removeTag,
	} = useTags();

	const defaultTagNames = defaultTags.map((tag) => tag.name);
	const allCategoryNames = [...customTags, ...defaultTagNames];

	const handleSwipeableOpen = useCallback((key: string) => {
		setOpenSwipeables((prev) => ({ ...prev, [key]: true }));
	}, []);

	const handleSwipeableClose = useCallback((key: string) => {
		setOpenSwipeables((prev) => ({ ...prev, [key]: false }));
	}, []);

	const closeOtherSwipeables = useCallback((tagName: string) => {
		Object.keys(swipeableRefs.current).forEach((key) => {
			if (key !== tagName) {
				swipeableRefs.current[key]?.close();
			}
		});
	}, []);

	const handleToggleSwipeable = useCallback(
		(tagName: string) => {
			const isOpen = openSwipeables[tagName];

			if (isOpen) {
				swipeableRefs.current[tagName]?.close();
				return;
			}

			closeOtherSwipeables(tagName);
			swipeableRefs.current[tagName]?.openRight();
		},
		[closeOtherSwipeables, openSwipeables],
	);

	const handleDeleteTag = useCallback(
		(tagName: string) => {
			swipeableRefs.current[tagName]?.close();
			confirmDelete(tagName, () => {
				void removeTag(tagName);
			});
		},
		[removeTag],
	);

	const handleWillOpen = useCallback(
		(tagName: string) => {
			closeOtherSwipeables(tagName);
			handleSwipeableOpen(tagName);
		},
		[closeOtherSwipeables, handleSwipeableOpen],
	);

	return (
		<View style={[styles.screen, { paddingTop: insets.top }]}>
			<StatusBar style="light" />

			<Box
				alignItems="center"
				flexDirection="row"
				paddingBottom="s16"
				paddingHorizontal="s20"
				paddingTop="s8"
			>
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
						size={BACK_ICON_SIZE}
						strokeWidth={ICON_STROKE_WIDTH}
					/>
				</TouchableOpacityBox>

				<Text color="white" fontWeight="semibold" preset="body_16/21">
					Categorias
				</Text>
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
				<KeyboardScreen
					bottomOffset={theme.spacing.s24}
					footer={
						<Box
							backgroundColor="surfaceMuted"
							paddingHorizontal="s20"
							paddingTop="s12"
						>
							<Button
								disabled={isLoading || isMutating}
								onPress={() => navigation.navigate("createCategory")}
								showRightIcon
								title="Adicionar categoria"
							/>
						</Box>
					}
					testID="manage-categories-keyboard-screen"
				>
					<Box
						gap="s28"
						paddingHorizontal="s20"
						paddingTop="s24"
						style={{ paddingBottom: theme.spacing.s24 }}
					>
						{isLoading ? (
							<TagsSkeleton />
						) : (
							<>
								<TagSection
									allCategoryNames={allCategoryNames}
									emptySubtitle="Use o botão abaixo para criar a primeira."
									emptyTitle="Nenhuma categoria personalizada"
									isMutating={isMutating}
									onDelete={handleDeleteTag}
									onToggle={handleToggleSwipeable}
									onWillClose={handleSwipeableClose}
									onWillOpen={handleWillOpen}
									openSwipeables={openSwipeables}
									subtitle="Deslize para a esquerda ou toque no card para remover."
									swipeableRef={(tagName, ref) => {
										swipeableRefs.current[tagName] = ref;
									}}
									tags={customTags}
									title="Personalizadas"
								/>

								<TagSection
									allCategoryNames={allCategoryNames}
									emptySubtitle="As categorias padrão removidas podem ser restauradas criando com o mesmo nome."
									emptyTitle="Nenhuma categoria padrão"
									isMutating={isMutating}
									onDelete={handleDeleteTag}
									onToggle={handleToggleSwipeable}
									onWillClose={handleSwipeableClose}
									onWillOpen={handleWillOpen}
									openSwipeables={openSwipeables}
									subtitle="Deslize para a esquerda ou toque no card para remover."
									swipeableRef={(tagName, ref) => {
										swipeableRefs.current[tagName] = ref;
									}}
									tags={defaultTagNames}
									title="Padrão"
								/>

								{errorMessage ? (
									<Text color="error" fontWeight="medium" preset="body_12/14">
										{errorMessage}
									</Text>
								) : null}
							</>
						)}
					</Box>
				</KeyboardScreen>
			</Box>
		</View>
	);
}

const styles = StyleSheet.create({
	screen: {
		backgroundColor: theme.colors.primary,
		flex: 1,
	},
});
