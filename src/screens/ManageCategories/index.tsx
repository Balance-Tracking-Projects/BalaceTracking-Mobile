import { memo, useCallback, useMemo, useRef, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useNavigation } from "@react-navigation/native";
import Swipeable, {
	type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Button } from "@components/Button";
import { Icon } from "@components/Icon";
import { SkeletonBlock, SkeletonGroup } from "@components/SkeletonBlock";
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
		<SkeletonGroup>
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
		</SkeletonGroup>
	);
}

type TagSwipeRowProps = {
	tagName: string;
	color: string;
	disabled?: boolean;
	isOpen: boolean;
	onToggle: (tagName: string) => void;
	onDelete: (tagName: string) => void;
	onWillOpen: (tagName: string) => void;
	onWillClose: (tagName: string) => void;
	registerSwipeableRef: (
		tagName: string,
		ref: SwipeableMethods | null,
	) => void;
};

const TagSwipeRow = memo(function TagSwipeRow({
	tagName,
	color,
	disabled,
	isOpen,
	onToggle,
	onDelete,
	onWillOpen,
	onWillClose,
	registerSwipeableRef,
}: TagSwipeRowProps) {
	const handleRef = useCallback(
		(ref: SwipeableMethods | null) => {
			registerSwipeableRef(tagName, ref);
		},
		[registerSwipeableRef, tagName],
	);

	const handlePressDelete = useCallback(() => {
		onDelete(tagName);
	}, [onDelete, tagName]);

	const handlePressToggle = useCallback(() => {
		onToggle(tagName);
	}, [onToggle, tagName]);

	const handleWillOpen = useCallback(() => {
		onWillOpen(tagName);
	}, [onWillOpen, tagName]);

	const handleWillClose = useCallback(() => {
		onWillClose(tagName);
	}, [onWillClose, tagName]);

	const renderRightActions = useCallback(
		() => (
			<Box flexDirection="row">
				<TouchableOpacityBox
					accessibilityLabel={`Remover ${tagName}`}
					accessibilityRole="button"
					alignItems="center"
					backgroundColor="surface"
					borderRadius="s12"
					disabled={disabled}
					gap="s8"
					justifyContent="center"
					marginLeft="s2"
					minHeight={ROW_MIN_HEIGHT}
					onPress={handlePressDelete}
					paddingVertical="s10"
					style={{ opacity: disabled ? 0.5 : 1 }}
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
		[disabled, handlePressDelete, tagName],
	);

	return (
		<Swipeable
			containerStyle={{ marginBottom: theme.spacing.s8 }}
			enabled={!disabled}
			friction={2}
			onSwipeableWillClose={handleWillClose}
			onSwipeableWillOpen={handleWillOpen}
			overshootRight={false}
			ref={handleRef}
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
				onPress={handlePressToggle}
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
					{tagName}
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
});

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
	registerSwipeableRef: (
		tagName: string,
		ref: SwipeableMethods | null,
	) => void;
};

const TagSection = memo(function TagSection({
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
	registerSwipeableRef,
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
							onDelete={onDelete}
							onToggle={onToggle}
							onWillClose={onWillClose}
							onWillOpen={onWillOpen}
							registerSwipeableRef={registerSwipeableRef}
							tagName={tag}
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
});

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

	const defaultTagNames = useMemo(
		() => defaultTags.map((tag) => tag.name),
		[defaultTags],
	);
	const allCategoryNames = useMemo(
		() => [...customTags, ...defaultTagNames],
		[customTags, defaultTagNames],
	);

	const registerSwipeableRef = useCallback(
		(tagName: string, ref: SwipeableMethods | null) => {
			if (ref) {
				swipeableRefs.current[tagName] = ref;
			} else {
				delete swipeableRefs.current[tagName];
			}
		},
		[],
	);

	const handleSwipeableOpen = useCallback((key: string) => {
		setOpenSwipeables((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
	}, []);

	const handleSwipeableClose = useCallback((key: string) => {
		setOpenSwipeables((prev) =>
			prev[key] ? { ...prev, [key]: false } : prev,
		);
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
			setOpenSwipeables((prev) => {
				if (prev[tagName]) {
					swipeableRefs.current[tagName]?.close();
				} else {
					closeOtherSwipeables(tagName);
					swipeableRefs.current[tagName]?.openRight();
				}
				return prev;
			});
		},
		[closeOtherSwipeables],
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
				<ScrollView
					contentContainerStyle={{
						flexGrow: 1,
						paddingBottom: theme.spacing.s24,
						paddingHorizontal: theme.spacing.s20,
						paddingTop: theme.spacing.s24,
					}}
					showsVerticalScrollIndicator={false}
					style={{ flex: 1 }}
					testID="manage-categories-keyboard-screen"
				>
					<Box gap="s28">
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
									registerSwipeableRef={registerSwipeableRef}
									subtitle="Deslize para a esquerda ou toque no card para remover."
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
									registerSwipeableRef={registerSwipeableRef}
									subtitle="Deslize para a esquerda ou toque no card para remover."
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
				</ScrollView>

				<Box
					backgroundColor="surfaceMuted"
					paddingHorizontal="s20"
					paddingTop="s12"
					style={{ paddingBottom: Math.max(insets.bottom, theme.spacing.s24) }}
				>
					<Button
						disabled={isLoading || isMutating}
						onPress={() => navigation.navigate("createCategory")}
						showRightIcon
						title="Adicionar categoria"
					/>
				</Box>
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
