import { useEffect, useMemo, useRef, useState } from "react";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Icon } from "@components/Icon";
import { Text } from "@components/Text";
import type { MonthlyCostItem, UpdateTransactionInput } from "@domain/chat";
import { tagStore } from "@store/tagStore";
import {
	DEFAULT_TAGS,
	getCategoryColor,
	splitCustomTags,
} from "@utils/defaultTags";
import { theme } from "@theme/theme";

import { EntrySummaryModal } from "./EntrySummaryModal";
import { EntryRowSkeleton } from "./GastosSessionSkeleton";
import {
	SORT_OPTIONS,
	SortEntriesModal,
	type SortOption,
} from "./SortEntriesModal";

const AVATAR_SIZE = theme.spacing.s40;
const ACTION_SIZE = theme.spacing.s28;
const ACTION_ICON_SIZE = theme.spacing.s14;
const CHEVRON_SIZE = theme.spacing.s16;
const ICON_STROKE_WIDTH = 2;
const ENTRIES_LIMIT = 5;
const SORT_SKELETON_DURATION_MS = 1500;

type RecentEntriesSectionProps = {
	entries: MonthlyCostItem[];
	categories: string[];
	formatCurrency: (value: number) => string;
	onEntriesUpdated: () => void;
	onUpdateEntry: (input: UpdateTransactionInput) => Promise<unknown>;
};

function formatEntryDate(value?: string): string {
	if (!value) {
		return "—";
	}

	const date = new Date(value);
	if (Number.isNaN(date.getTime())) {
		return "—";
	}

	return new Intl.DateTimeFormat("pt-BR", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
	}).format(date);
}

function getEntryTime(entry: MonthlyCostItem): number {
	const raw = entry.spentDate ?? entry.createdDate;
	if (!raw) {
		return 0;
	}

	const time = new Date(raw).getTime();
	return Number.isNaN(time) ? 0 : time;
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

export function RecentEntriesSection({
	entries,
	categories,
	formatCurrency,
	onEntriesUpdated,
	onUpdateEntry,
}: RecentEntriesSectionProps) {
	const [selectedEntry, setSelectedEntry] = useState<MonthlyCostItem | null>(
		null,
	);
	const [sortBy, setSortBy] = useState<SortOption>("recente");
	const [isSortMenuOpen, setIsSortMenuOpen] = useState(false);
	const [isSortLoading, setIsSortLoading] = useState(false);
	const sortLoadingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
		null,
	);
	const apiTags = tagStore((state) => state.tags);

	useEffect(() => {
		return () => {
			if (sortLoadingTimerRef.current) {
				clearTimeout(sortLoadingTimerRef.current);
			}
		};
	}, []);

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
		setIsSortLoading(true);

		if (sortLoadingTimerRef.current) {
			clearTimeout(sortLoadingTimerRef.current);
		}

		sortLoadingTimerRef.current = setTimeout(() => {
			setIsSortLoading(false);
			sortLoadingTimerRef.current = null;
		}, SORT_SKELETON_DURATION_MS);
	};

	return (
		<>
			<Box gap="s12" marginBottom="s16">
				<Box
					alignItems="center"
					flexDirection="row"
					justifyContent="space-between"
					paddingHorizontal="s4"
				>
					<Text color="textPrimary" fontWeight="bold" preset="body_12/14">
						LANÇAMENTOS
					</Text>

					<Box alignItems="center" flexDirection="row" gap="s8">
						<TouchableOpacityBox
							accessibilityLabel="Buscar lançamentos"
							accessibilityRole="button"
							alignItems="center"
							backgroundColor="surfaceMuted"
							borderRadius="s50"
							height={ACTION_SIZE}
							justifyContent="center"
							width={ACTION_SIZE}
						>
							<Icon
								color="textSecondary"
								icon="Search"
								size={ACTION_ICON_SIZE}
								strokeWidth={ICON_STROKE_WIDTH}
							/>
						</TouchableOpacityBox>
						<TouchableOpacityBox
							accessibilityLabel="Filtrar lançamentos"
							accessibilityRole="button"
							alignItems="center"
							backgroundColor="surfaceMuted"
							borderRadius="s50"
							height={ACTION_SIZE}
							justifyContent="center"
							width={ACTION_SIZE}
						>
							<Icon
								color="textSecondary"
								icon="ListFilter"
								size={ACTION_ICON_SIZE}
								strokeWidth={ICON_STROKE_WIDTH}
							/>
						</TouchableOpacityBox>
						<TouchableOpacityBox
							accessibilityLabel={`Ordenar por ${sortLabel.toLowerCase()}`}
							accessibilityRole="button"
							alignItems="center"
							backgroundColor="surfaceMuted"
							borderRadius="s50"
							flexDirection="row"
							gap="s4"
							height={ACTION_SIZE}
							justifyContent="center"
							onPress={() => setIsSortMenuOpen(true)}
							paddingHorizontal="s10"
						>
							<Icon
								color="textSecondary"
								icon="ArrowUpDown"
								size={ACTION_ICON_SIZE}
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

				{isSortLoading ? (
					Array.from({ length: ENTRIES_LIMIT }).map((_, index) => (
						<EntryRowSkeleton key={`sort-entry-skel-${index}`} />
					))
				) : sortedEntries.length === 0 ? (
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

						return (
							<TouchableOpacityBox
								accessibilityRole="button"
								activeOpacity={0.85}
								alignItems="center"
								backgroundColor="surface"
								borderRadius="s20"
								flexDirection="row"
								gap="s12"
								key={`${entry.id ?? entry.title}-${entry.spentDate ?? index}`}
								onPress={() => setSelectedEntry(entry)}
								padding="s14"
								style={{
									borderColor: theme.colors.border,
									borderWidth: 1,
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
