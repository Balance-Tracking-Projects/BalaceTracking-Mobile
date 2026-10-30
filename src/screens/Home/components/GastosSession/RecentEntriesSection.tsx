import { useEffect, useMemo, useRef, useState } from "react";
import { type LayoutChangeEvent } from "react-native";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Icon } from "@components/Icon";
import { Text } from "@components/Text";
import type { MonthlyCostItem, UpdateTransactionInput } from "@domain/chat";
import { entryHighlightStore } from "@store/entryHighlightStore";
import { tagStore } from "@store/tagStore";
import {
	DEFAULT_TAGS,
	getCategoryColor,
	splitCustomTags,
} from "@utils/defaultTags";
import { theme } from "@theme/theme";
import { formatApiDate, parseApiDateTime } from "@utils/parseApiDateTime";

import { EntrySummaryModal } from "./EntrySummaryModal";
import {
	SORT_OPTIONS,
	SortEntriesModal,
	type SortOption,
} from "./SortEntriesModal";

const AVATAR_SIZE = theme.spacing.s40;
const CHEVRON_SIZE = theme.spacing.s16;
const ICON_STROKE_WIDTH = 2;
const ENTRIES_LIMIT = 20;
const HIGHLIGHT_MS = 2000;
const HIGHLIGHT_MARGIN = theme.spacing.s8;

type RecentEntriesSectionProps = {
	entries: MonthlyCostItem[];
	categories: string[];
	formatCurrency: (value: number) => string;
	onEntriesUpdated: () => void;
	onUpdateEntry: (input: UpdateTransactionInput) => Promise<unknown>;
	onRequestScrollToY?: (y: number) => void;
};

function formatEntryDate(value?: string): string {
	return formatApiDate(value);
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

export function RecentEntriesSection({
	entries,
	categories,
	formatCurrency,
	onEntriesUpdated,
	onUpdateEntry,
	onRequestScrollToY,
}: RecentEntriesSectionProps) {
	const [selectedEntry, setSelectedEntry] = useState<MonthlyCostItem | null>(
		null,
	);
	const [sortBy, setSortBy] = useState<SortOption>("recente");
	const [isSortMenuOpen, setIsSortMenuOpen] = useState(false);
	const [highlightedKey, setHighlightedKey] = useState<string | null>(null);
	const apiTags = tagStore((state) => state.tags);
	const highlightRequestId = entryHighlightStore((state) => state.requestId);
	const highlightEntryId = entryHighlightStore((state) => state.entryId);
	const highlightRecurringId = entryHighlightStore((state) => state.recurringId);
	const rowOffsetsRef = useRef<Record<string, number>>({});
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

	const sortedEntries = useMemo(
		() => sortEntries(entries, sortBy).slice(0, ENTRIES_LIMIT),
		[entries, sortBy],
	);

	const sortLabel =
		SORT_OPTIONS.find((option) => option.value === sortBy)?.label ?? "Recente";

	const selectedCategory = selectedEntry?.tags[0]?.trim() || "Outros";

	const handleSaveEntry = async (input: UpdateTransactionInput) => {
		await onUpdateEntry(input);
		onEntriesUpdated();
	};

	const handleSelectSort = (option: SortOption) => {
		setIsSortMenuOpen(false);

		if (option === sortBy) {
			return;
		}

		setSortBy(option);
	};

	const resolveEntryKey = (entry: MonthlyCostItem, index: number) =>
		entry.id ??
		`${entry.recurringTransactionId ?? entry.title}-${entry.spentDate ?? index}`;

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
		const key = resolveEntryKey(target, sortedEntries.indexOf(target));
		setHighlightedKey(key);

		const scrollAttempts = [80, 220, 480];
		const scrollTimers = scrollAttempts.map((delay) =>
			setTimeout(() => {
				const rowY = rowOffsetsRef.current[key];
				if (typeof rowY !== "number" || !onRequestScrollToY) {
					return;
				}
				// Empurra um pouco mais pra baixo para o card ficar visível na viewport.
				onRequestScrollToY(
					sectionOffsetRef.current + rowY - theme.spacing.s24,
				);
			}, delay),
		);

		return () => {
			for (const timer of scrollTimers) {
				clearTimeout(timer);
			}
		};
	}, [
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

	return (
		<>
			<Box
				gap="s12"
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
					<Text color="textPrimary" fontWeight="bold" preset="headline_20/25">
						LANÇAMENTOS
					</Text>

					<Box alignItems="center" flexDirection="row" gap="s8">
						<TouchableOpacityBox
							accessibilityLabel="Buscar lançamentos"
							accessibilityRole="button"
							alignItems="center"
							backgroundColor="surface"
							borderRadius="s50"
							height={theme.spacing.s36}
							justifyContent="center"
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
							backgroundColor="surface"
							borderRadius="s50"
							height={theme.spacing.s36}
							justifyContent="center"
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
							Nenhum lançamento neste período.
						</Text>
					</Box>
				) : (
					sortedEntries.map((entry, index) => {
						const category = entry.tags[0]?.trim() || "Outros";
						const color = getCategoryColor(category, colorScope);
						const initial = entry.title.trim().charAt(0).toUpperCase() || "?";
						const key = resolveEntryKey(entry, index);
						const isHighlighted = highlightedKey === key;

						return (
							<TouchableOpacityBox
								key={key}
								accessibilityRole="button"
								activeOpacity={0.85}
								alignItems="center"
								backgroundColor="surface"
								borderRadius="s20"
								flexDirection="row"
								gap="s12"
								onLayout={(event: LayoutChangeEvent) => {
									rowOffsetsRef.current[key] = event.nativeEvent.layout.y;
								}}
								onPress={() => setSelectedEntry(entry)}
								padding="s14"
								style={{
									borderColor: isHighlighted
										? theme.colors.success
										: theme.colors.border,
									borderWidth: isHighlighted ? 2 : 1,
									marginVertical: isHighlighted ? HIGHLIGHT_MARGIN : 0,
								}}
							>
								<Box
									alignItems="center"
									borderRadius="s50"
									height={AVATAR_SIZE}
									justifyContent="center"
									style={{ backgroundColor: color }}
									width={AVATAR_SIZE}
								>
									<Text color="white" fontWeight="bold" preset="body_14/20">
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
										{category} · {formatEntryDate(entry.spentDate)}
									</Text>
								</Box>

								<Box alignItems="flex-end" gap="s4">
									<Text
										color="textPrimary"
										fontWeight="bold"
										preset="body_14/20"
									>
										{formatCurrency(entry.price)}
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
					})
				)}
			</Box>

			<SortEntriesModal
				onClose={() => setIsSortMenuOpen(false)}
				onSelect={handleSelectSort}
				selected={sortBy}
				visible={isSortMenuOpen}
			/>

			<EntrySummaryModal
				categoryColor={getCategoryColor(selectedCategory, colorScope)}
				entry={selectedEntry}
				onClose={() => setSelectedEntry(null)}
				onSave={handleSaveEntry}
			/>
		</>
	);
}
