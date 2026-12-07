import { useFocusEffect, useNavigation } from "@react-navigation/native";
import {
	Fragment,
	memo,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { StyleSheet, type LayoutChangeEvent } from "react-native";

import { Box, InputBox, TouchableOpacityBox } from "@components/Box";
import { Icon } from "@components/Icon";
import { Text } from "@components/Text";
import type { MonthlyCostItem } from "@domain/chat";
import type { TAppTabCompositeNavigationProp } from "@routes/types";
import { entryHighlightStore } from "@store/entryHighlightStore";
import { tagStore } from "@store/tagStore";
import {
	DEFAULT_TAGS,
	getCategoryColor,
	splitCustomTags,
} from "@utils/defaultTags";
import { theme } from "@theme/theme";
import { formatApiDate, parseApiDateTime } from "@utils/parseApiDateTime";

import { FilterEntriesModal } from "./FilterEntriesModal";
import { formatDayDiffLabel, groupEntriesByDate } from "./groupEntriesByDate";
import {
	SORT_OPTIONS,
	SortEntriesModal,
	type SortOption,
} from "./SortEntriesModal";

const AVATAR_SIZE = theme.spacing.s36;
const CHEVRON_SIZE = theme.spacing.s14;
const ICON_STROKE_WIDTH = 2;
const ENTRIES_LIMIT = 20;
const HIGHLIGHT_MS = 2000;
const HIGHLIGHT_MARGIN = theme.spacing.s4;

type RecentEntriesSectionProps = {
	entries: MonthlyCostItem[];
	categories: string[];
	formatCurrency: (value: number) => string;
	month: number;
	year: number;
	onEntriesUpdated: () => void;
	onRequestScrollToY?: (y: number) => void;
};

const PLANNED_ACCENT = "#E8A838";

function formatEntryDate(value?: string): string {
	return formatApiDate(value);
}

function resolveEntryKey(entry: MonthlyCostItem, index: number): string {
	return (
		entry.id ??
		`${entry.recurringTransactionId ?? entry.title}-${entry.spentDate ?? index}`
	);
}

function getEntryTime(entry: MonthlyCostItem): number {
	const raw = entry.spentDate ?? entry.createdDate;
	return parseApiDateTime(raw)?.getTime() ?? 0;
}

function sortEntries(
	entries: MonthlyCostItem[],
	sortBy: SortOption,
): MonthlyCostItem[] {
	const sorted = [...entries];

	switch (sortBy) {
		case "antigo":
			return sorted.sort((left, right) => getEntryTime(left) - getEntryTime(right));
		case "maior":
			return sorted.sort((left, right) => right.price - left.price);
		case "menor":
			return sorted.sort((left, right) => left.price - right.price);
		case "recente":
		default:
			return sorted.sort((left, right) => getEntryTime(right) - getEntryTime(left));
	}
}

function entryMatchesHighlight(
	entry: MonthlyCostItem,
	entryId: string | null,
	recurringId: string | null,
): boolean {
	if (entryId && entry.id === entryId) {
		return true;
	}
	if (recurringId && entry.recurringTransactionId === recurringId) {
		return true;
	}
	return false;
}

type EntryCardProps = {
	entry: MonthlyCostItem;
	entryKey: string;
	groupKey: string | null;
	showDateInSubtitle: boolean;
	isHighlighted: boolean;
	avatarColor: string;
	formatCurrency: (value: number) => string;
	onPress: (entry: MonthlyCostItem) => void;
	onRowLayout: (key: string, y: number, groupKey: string | null) => void;
};

const EntryCard = memo(function EntryCard({
	entry,
	entryKey,
	groupKey,
	showDateInSubtitle,
	isHighlighted,
	avatarColor,
	formatCurrency,
	onPress,
	onRowLayout,
}: EntryCardProps) {
	const category = entry.tags[0]?.trim() || "Outros";
	const initial = entry.title.trim().charAt(0).toUpperCase() || "?";
	const isIncome = entry.type === "INCOME";
	const isPlanned = entry.status === "PLANNED";
	const isVariablePlanned = isPlanned && entry.amountType === "VARIABLE";
	const amountLabel = isVariablePlanned
		? "—"
		: isIncome
			? `+${formatCurrency(entry.price)}`
			: formatCurrency(entry.price);

	const handleLayout = useCallback(
		(event: LayoutChangeEvent) => {
			onRowLayout(entryKey, event.nativeEvent.layout.y, groupKey);
		},
		[entryKey, groupKey, onRowLayout],
	);

	const handlePress = useCallback(() => {
		onPress(entry);
	}, [entry, onPress]);

	return (
		<TouchableOpacityBox
			accessibilityRole="button"
			activeOpacity={0.85}
			alignItems="center"
			backgroundColor="surface"
			borderRadius="s16"
			flexDirection="row"
			gap="s10"
			onLayout={handleLayout}
			onPress={handlePress}
			paddingHorizontal="s12"
			paddingVertical="s10"
			style={{
				borderColor: isHighlighted
					? theme.colors.success
					: isPlanned
						? PLANNED_ACCENT
						: theme.colors.border,
				borderWidth: isHighlighted || isPlanned ? 2 : 1,
				marginVertical: isHighlighted ? HIGHLIGHT_MARGIN : 0,
				opacity: isPlanned ? 0.92 : 1,
			}}
		>
			<Box
				alignItems="center"
				borderRadius="s50"
				height={AVATAR_SIZE}
				justifyContent="center"
				style={{
					backgroundColor: isPlanned ? PLANNED_ACCENT : avatarColor,
				}}
				width={AVATAR_SIZE}
			>
				<Text color="white" fontWeight="bold" preset="body_14/16">
					{initial}
				</Text>
			</Box>

			<Box flex={1} gap="s2">
				<Text
					color="textPrimary"
					fontWeight="semibold"
					numberOfLines={1}
					preset="body_14/20"
				>
					{entry.title}
				</Text>
				<Text
					color="textSecondary"
					fontWeight="regular"
					numberOfLines={1}
					preset="body_12/14"
				>
					{isPlanned
						? `Pendente · ${category}`
						: showDateInSubtitle
							? `${category} · ${formatEntryDate(entry.spentDate)}`
							: category}
				</Text>
			</Box>

			<Box alignItems="center" flexDirection="row" gap="s4">
				<Text
					color={isIncome ? undefined : "textPrimary"}
					fontWeight="bold"
					preset="body_14/20"
					style={isIncome ? { color: "#3B82F6" } : undefined}
				>
					{amountLabel}
				</Text>
				<Icon
					color="neutral__06"
					icon="ChevronRight"
					size={CHEVRON_SIZE}
					strokeWidth={ICON_STROKE_WIDTH}
				/>
			</Box>
		</TouchableOpacityBox>
	);
});

export const RecentEntriesSection = memo(function RecentEntriesSection({
	entries,
	categories,
	formatCurrency,
	month,
	year,
	onEntriesUpdated,
	onRequestScrollToY,
}: RecentEntriesSectionProps) {
	const navigation = useNavigation<TAppTabCompositeNavigationProp>();
	const [sortBy, setSortBy] = useState<SortOption>("recente");
	const [isSortMenuOpen, setIsSortMenuOpen] = useState(false);
	const [isFilterMenuOpen, setIsFilterMenuOpen] = useState(false);
	const [isSearchOpen, setIsSearchOpen] = useState(false);
	const [searchQuery, setSearchQuery] = useState("");
	const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
	const [highlightedKey, setHighlightedKey] = useState<string | null>(null);
	const apiTags = tagStore((state) => state.tags);
	const highlightRequestId = entryHighlightStore((state) => state.requestId);
	const highlightEntryId = entryHighlightStore((state) => state.entryId);
	const highlightRecurringId = entryHighlightStore((state) => state.recurringId);
	const rowOffsetsRef = useRef<
		Record<string, { y: number; groupKey: string | null }>
	>({});
	const listOffsetRef = useRef(0);
	const groupOffsetsRef = useRef<Record<string, number>>({});
	const sectionOffsetRef = useRef(0);
	const handledRequestRef = useRef(0);

	const colorScope = useMemo(
		() => [
			...DEFAULT_TAGS.map((tag) => tag.name),
			...splitCustomTags(apiTags),
			...categories,
		],
		[apiTags, categories],
	);

	const filterCategories = useMemo(() => {
		const names = new Set<string>();
		for (const name of categories) {
			const trimmed = name.trim();
			if (trimmed) {
				names.add(trimmed);
			}
		}
		for (const entry of entries) {
			const tag = entry.tags[0]?.trim() || "Outros";
			names.add(tag);
		}
		return [...names].sort((left, right) => left.localeCompare(right, "pt-BR"));
	}, [categories, entries]);

	const filteredEntries = useMemo(() => {
		let list = entries;
		const query = searchQuery.trim().toLowerCase();

		if (query) {
			list = list.filter((entry) =>
				entry.title.toLowerCase().includes(query),
			);
		}

		if (categoryFilter) {
			list = list.filter(
				(entry) => (entry.tags[0]?.trim() || "Outros") === categoryFilter,
			);
		}

		return list;
	}, [categoryFilter, entries, searchQuery]);

	const sortedEntries = useMemo(
		() => sortEntries(filteredEntries, sortBy).slice(0, ENTRIES_LIMIT),
		[filteredEntries, sortBy],
	);

	const isGroupedByDate = sortBy === "recente" || sortBy === "antigo";

	const dateGroups = useMemo(
		() => (isGroupedByDate ? groupEntriesByDate(sortedEntries, year) : []),
		[isGroupedByDate, sortedEntries, year],
	);

	const entryKeyMap = useMemo(() => {
		const map = new Map<MonthlyCostItem, string>();
		sortedEntries.forEach((entry, index) => {
			map.set(entry, resolveEntryKey(entry, index));
		});
		return map;
	}, [sortedEntries]);

	useEffect(() => {
		const nextKeys = new Set(entryKeyMap.values());
		for (const key of Object.keys(rowOffsetsRef.current)) {
			if (!nextKeys.has(key)) {
				delete rowOffsetsRef.current[key];
			}
		}

		const nextGroupKeys = new Set(dateGroups.map((group) => group.key));
		for (const key of Object.keys(groupOffsetsRef.current)) {
			if (!nextGroupKeys.has(key)) {
				delete groupOffsetsRef.current[key];
			}
		}
	}, [dateGroups, entryKeyMap]);

	const sortLabel =
		SORT_OPTIONS.find((option) => option.value === sortBy)?.label ?? "Recente";

	const shouldRefreshOnFocusRef = useRef(false);

	useFocusEffect(
		useCallback(() => {
			if (!shouldRefreshOnFocusRef.current) {
				return;
			}
			shouldRefreshOnFocusRef.current = false;
			onEntriesUpdated();
		}, [onEntriesUpdated]),
	);

	const openEntry = useCallback(
		(entry: MonthlyCostItem) => {
			shouldRefreshOnFocusRef.current = true;
			if (entry.status === "PLANNED") {
				navigation.navigate("confirmTransaction", { entry, month, year });
				return;
			}
			navigation.navigate("entrySummary", { entry });
		},
		[month, navigation, year],
	);

	const handleRowLayout = useCallback(
		(key: string, y: number, groupKey: string | null) => {
			rowOffsetsRef.current[key] = { y, groupKey };
		},
		[],
	);

	const handleCloseFilterMenu = useCallback(() => {
		setIsFilterMenuOpen(false);
	}, []);

	const handleCloseSortMenu = useCallback(() => {
		setIsSortMenuOpen(false);
	}, []);

	const handleSelectSort = useCallback(
		(option: SortOption) => {
			setIsSortMenuOpen(false);

			if (option === sortBy) {
				return;
			}

			setSortBy(option);
		},
		[sortBy],
	);

	const handleSelectCategoryFilter = useCallback((category: string | null) => {
		setIsFilterMenuOpen(false);
		setCategoryFilter(category);
	}, []);

	const toggleSearch = () => {
		setIsSearchOpen((current) => {
			const next = !current;
			if (!next) {
				setSearchQuery("");
			} else {
				requestAnimationFrame(() => {
					onRequestScrollToY?.(Math.max(sectionOffsetRef.current - 12, 0));
				});
			}
			return next;
		});
	};

	useEffect(() => {
		if (!highlightRequestId || highlightRequestId === handledRequestRef.current) {
			return;
		}

		if (!highlightEntryId && !highlightRecurringId) {
			return;
		}

		const target = sortedEntries.find((entry) =>
			entryMatchesHighlight(entry, highlightEntryId, highlightRecurringId),
		);

		if (!target) {
			return;
		}

		handledRequestRef.current = highlightRequestId;
		const key =
			entryKeyMap.get(target) ??
			resolveEntryKey(target, sortedEntries.indexOf(target));
		setHighlightedKey(key);

		const scrollAttempts = [80, 220, 480];
		const scrollTimers = scrollAttempts.map((delay) =>
			setTimeout(() => {
				const rowMeta = rowOffsetsRef.current[key];
				if (!rowMeta || !onRequestScrollToY) {
					return;
				}
				const groupY = rowMeta.groupKey
					? (groupOffsetsRef.current[rowMeta.groupKey] ?? 0)
					: 0;
				// Empurra um pouco mais pra baixo para o card ficar visível na viewport.
				onRequestScrollToY(
					sectionOffsetRef.current +
						listOffsetRef.current +
						groupY +
						rowMeta.y -
						theme.spacing.s24,
				);
			}, delay),
		);

		return () => {
			for (const timer of scrollTimers) {
				clearTimeout(timer);
			}
		};
	}, [
		entryKeyMap,
		highlightEntryId,
		highlightRecurringId,
		highlightRequestId,
		onRequestScrollToY,
		sortedEntries,
	]);

	useEffect(() => {
		if (!highlightedKey) {
			return;
		}

		const clearHighlightTimer = setTimeout(() => {
			setHighlightedKey(null);
			entryHighlightStore.getState().clear();
		}, HIGHLIGHT_MS);

		return () => clearTimeout(clearHighlightTimer);
	}, [highlightedKey]);

	const renderEntryCard = (
		entry: MonthlyCostItem,
		key: string,
		groupKey: string | null,
		showDateInSubtitle: boolean,
	) => {
		const category = entry.tags[0]?.trim() || "Outros";
		const color = getCategoryColor(category, colorScope);

		return (
			<EntryCard
				avatarColor={color}
				entry={entry}
				entryKey={key}
				formatCurrency={formatCurrency}
				groupKey={groupKey}
				isHighlighted={highlightedKey === key}
				key={key}
				onPress={openEntry}
				onRowLayout={handleRowLayout}
				showDateInSubtitle={showDateInSubtitle}
			/>
		);
	};

	return (
		<>
			<Box
				gap="s10"
				marginBottom="s16"
				onLayout={(event: LayoutChangeEvent) => {
					sectionOffsetRef.current = event.nativeEvent.layout.y;
				}}
			>
				<Box
					alignItems="center"
					flexDirection="row"
					justifyContent="space-between"
				>
					<Text color="textPrimary" fontWeight="bold" preset="body_12/14">
						LANÇAMENTOS
					</Text>

					<Box alignItems="center" flexDirection="row" gap="s8">
						<TouchableOpacityBox
							accessibilityLabel="Buscar lançamentos"
							accessibilityRole="button"
							alignItems="center"
							backgroundColor={isSearchOpen ? "surfaceMuted" : "surface"}
							borderRadius="s50"
							height={theme.spacing.s36}
							justifyContent="center"
							onPress={toggleSearch}
							width={theme.spacing.s36}
							style={{
								borderColor: theme.colors.border,
								borderWidth: 1,
							}}
						>
							<Icon
								color="textSecondary"
								icon="Search"
								size={16}
								strokeWidth={ICON_STROKE_WIDTH}
							/>
						</TouchableOpacityBox>
						<TouchableOpacityBox
							accessibilityLabel="Filtrar lançamentos"
							accessibilityRole="button"
							alignItems="center"
							backgroundColor={
								categoryFilter ? "surfaceMuted" : "surface"
							}
							borderRadius="s50"
							height={theme.spacing.s36}
							justifyContent="center"
							onPress={() => setIsFilterMenuOpen(true)}
							width={theme.spacing.s36}
							style={{
								borderColor: theme.colors.border,
								borderWidth: 1,
							}}
						>
							<Icon
								color="textSecondary"
								icon="ListFilter"
								size={16}
								strokeWidth={ICON_STROKE_WIDTH}
							/>
						</TouchableOpacityBox>
						<TouchableOpacityBox
							accessibilityRole="button"
							alignItems="center"
							backgroundColor="surface"
							borderRadius="s50"
							flexDirection="row"
							gap="s4"
							onPress={() => setIsSortMenuOpen(true)}
							paddingHorizontal="s10"
							paddingVertical="s8"
							style={{
								borderColor: theme.colors.border,
								borderWidth: 1,
							}}
						>
							<Icon
								color="textSecondary"
								icon="ArrowUpDown"
								size={14}
								strokeWidth={ICON_STROKE_WIDTH}
							/>
							<Text
								color="textSecondary"
								fontWeight="medium"
								preset="body_12/14"
							>
								{sortLabel}
							</Text>
						</TouchableOpacityBox>
					</Box>
				</Box>

				{isSearchOpen ? (
					<Box
						alignItems="center"
						backgroundColor="surface"
						borderRadius="s20"
						flexDirection="row"
						minHeight={theme.spacing.s56}
						paddingHorizontal="s16"
						paddingVertical="s14"
						style={{
							borderColor: theme.colors.border,
							borderWidth: 1,
						}}
					>
						<Icon
							color="textSecondary"
							icon="Search"
							size={20}
							strokeWidth={ICON_STROKE_WIDTH}
						/>
						<Box flex={1} justifyContent="center" marginLeft="s12" minHeight={theme.spacing.s28}>
							<InputBox
								autoFocus
								color="textPrimary"
								onChangeText={setSearchQuery}
								placeholder="Buscar por título"
								placeholderTextColor={theme.colors.textSecondary}
								style={{
									fontSize: 16,
									lineHeight: 22,
									minHeight: theme.spacing.s28,
									paddingVertical: theme.spacing.s4,
								}}
								value={searchQuery}
							/>
						</Box>
						{searchQuery.length > 0 ? (
							<TouchableOpacityBox
								accessibilityLabel="Limpar busca"
								accessibilityRole="button"
								onPress={() => setSearchQuery("")}
								padding="s4"
							>
								<Icon
									color="textSecondary"
									icon="X"
									size={14}
									strokeWidth={ICON_STROKE_WIDTH}
								/>
							</TouchableOpacityBox>
						) : null}
					</Box>
				) : null}

				{sortedEntries.length === 0 ? (
					<Box
						backgroundColor="surface"
						borderRadius="s20"
						padding="s16"
						style={{
							borderColor: theme.colors.border,
							borderWidth: 1,
						}}
					>
						<Text color="textSecondary" fontWeight="regular" preset="body_14/20">
							{searchQuery.trim() || categoryFilter
								? "Nenhum lançamento encontrado."
								: "Nenhum lançamento neste período."}
						</Text>
					</Box>
				) : isGroupedByDate ? (
					<Box
						onLayout={(event: LayoutChangeEvent) => {
							listOffsetRef.current = event.nativeEvent.layout.y;
						}}
					>
						{dateGroups.map((group, groupIndex) => (
							<Fragment key={group.key}>
								{groupIndex > 0 ? (
									group.daysSincePrevious !== null ? (
										<Box
											alignItems="center"
											flexDirection="row"
											gap="s8"
											paddingHorizontal="s8"
											paddingVertical="s8"
										>
											<Box
												flex={1}
												style={{
													backgroundColor: theme.colors.border,
													height: StyleSheet.hairlineWidth,
												}}
											/>
											<Text
												color="textSecondary"
												fontWeight="medium"
												preset="body_10/16"
											>
												{formatDayDiffLabel(group.daysSincePrevious)}
											</Text>
											<Box
												flex={1}
												style={{
													backgroundColor: theme.colors.border,
													height: StyleSheet.hairlineWidth,
												}}
											/>
										</Box>
									) : (
										<Box height={theme.spacing.s12} />
									)
								) : null}

								<Box
									gap="s6"
									onLayout={(event: LayoutChangeEvent) => {
										groupOffsetsRef.current[group.key] =
											event.nativeEvent.layout.y;
									}}
								>
									<Box paddingHorizontal="s4">
										<Text
											color="textSecondary"
											fontWeight="semibold"
											preset="body_12/14"
										>
											{group.label}
										</Text>
									</Box>

									{group.entries.map((entry, index) =>
										renderEntryCard(
											entry,
											entryKeyMap.get(entry) ?? resolveEntryKey(entry, index),
											group.key,
											false,
										),
									)}
								</Box>
							</Fragment>
						))}
					</Box>
				) : (
					<Box
						gap="s6"
						onLayout={(event: LayoutChangeEvent) => {
							listOffsetRef.current = event.nativeEvent.layout.y;
						}}
					>
						{sortedEntries.map((entry, index) =>
							renderEntryCard(
								entry,
								entryKeyMap.get(entry) ?? resolveEntryKey(entry, index),
								null,
								true,
							),
						)}
					</Box>
				)}
			</Box>

			<FilterEntriesModal
				categories={filterCategories}
				onClose={handleCloseFilterMenu}
				onSelect={handleSelectCategoryFilter}
				selectedCategory={categoryFilter}
				visible={isFilterMenuOpen}
			/>

			<SortEntriesModal
				onClose={handleCloseSortMenu}
				onSelect={handleSelectSort}
				selected={sortBy}
				visible={isSortMenuOpen}
			/>
		</>
	);
});
