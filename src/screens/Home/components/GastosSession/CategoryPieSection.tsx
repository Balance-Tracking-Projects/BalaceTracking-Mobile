import { memo, useMemo, useState } from "react";
import { PieChart } from "react-native-gifted-charts";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Icon } from "@components/Icon";
import { Text } from "@components/Text";
import type { CostCategorySummary } from "@hooks/useCosts";
import { tagStore } from "@store/tagStore";
import {
	DEFAULT_TAGS,
	getCategoryColor,
	splitCustomTags,
} from "@utils/defaultTags";
import { theme } from "@theme/theme";

const CHART_RADIUS = 50;
const CHART_INNER_RADIUS = 32;
const DOT_SIZE = theme.spacing.s10;
const ACTION_SIZE = theme.spacing.s28;
const ACTION_ICON_SIZE = theme.spacing.s14;
const ICON_STROKE_WIDTH = 2;

type CategoryPieSectionProps = {
	categories: CostCategorySummary[];
	formatCurrency: (value: number) => string;
	onAddCategory?: () => void;
};

function useCategoryColorScope(extraNames: string[]): string[] {
	const apiTags = tagStore((state) => state.tags);
	const removedDefaultTags = tagStore((state) => state.removedDefaultTags);

	return useMemo(
		() => [
			...DEFAULT_TAGS.map((tag) => tag.name),
			...splitCustomTags(apiTags),
			...extraNames,
			...removedDefaultTags,
		],
		[apiTags, extraNames, removedDefaultTags],
	);
}

function formatPercentage(value: number, total: number): string {
	if (total <= 0) {
		return "0%";
	}

	const percent = (value / total) * 100;
	const formatted =
		percent >= 10 || percent === 0
			? percent.toFixed(0)
			: percent.toFixed(1).replace(".", ",");

	return `${formatted}%`;
}

export const CategoryPieSection = memo(function CategoryPieSection({
	categories,
	formatCurrency,
	onAddCategory,
}: CategoryPieSectionProps) {
	const [showPercentages, setShowPercentages] = useState(false);
	const [isHidden, setIsHidden] = useState(false);
	const categoryNames = useMemo(
		() => categories.map((category) => category.name),
		[categories],
	);
	const colorScope = useCategoryColorScope(categoryNames);
	const totalAmount = useMemo(
		() => categories.reduce((sum, category) => sum + category.total, 0),
		[categories],
	);
	const pieData = useMemo(
		() =>
			categories.map((category) => ({
				value: category.total,
				color: getCategoryColor(category.name, colorScope),
				text: category.name,
			})),
		[categories, colorScope],
	);

	return (
		<Box
			backgroundColor="surface"
			borderRadius="s20"
			marginBottom="s16"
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
				marginBottom={isHidden ? "s0" : "s16"}
			>
				<Text color="textPrimary" fontWeight="bold" preset="body_12/14">
					POR CATEGORIA
				</Text>

				<Box alignItems="center" flexDirection="row" gap="s8">
					{onAddCategory ? (
						<TouchableOpacityBox
							accessibilityLabel="Gerenciar categorias"
							accessibilityRole="button"
							alignItems="center"
							backgroundColor="surfaceMuted"
							borderRadius="s50"
							height={ACTION_SIZE}
							justifyContent="center"
							onPress={onAddCategory}
							width={ACTION_SIZE}
						>
							<Icon
								color="textSecondary"
								icon="Plus"
								size={ACTION_ICON_SIZE}
								strokeWidth={ICON_STROKE_WIDTH}
							/>
						</TouchableOpacityBox>
					) : null}
					<TouchableOpacityBox
						accessibilityLabel={
							showPercentages
								? "Mostrar valores em reais"
								: "Mostrar porcentagens"
						}
						accessibilityRole="button"
						accessibilityState={{ selected: showPercentages }}
						alignItems="center"
						borderRadius="s50"
						height={ACTION_SIZE}
						justifyContent="center"
						onPress={() => setShowPercentages((current) => !current)}
						style={{
							backgroundColor: showPercentages
								? "rgba(53, 107, 125, 0.16)"
								: theme.colors.surfaceMuted,
						}}
						width={ACTION_SIZE}
					>
						<Icon
							color={showPercentages ? "primary" : "textSecondary"}
							icon="Percent"
							size={ACTION_ICON_SIZE}
							strokeWidth={ICON_STROKE_WIDTH}
						/>
					</TouchableOpacityBox>
					<TouchableOpacityBox
						accessibilityLabel={
							isHidden ? "Mostrar gráfico por categoria" : "Ocultar gráfico"
						}
						accessibilityRole="button"
						alignItems="center"
						backgroundColor="surfaceMuted"
						borderRadius="s50"
						height={ACTION_SIZE}
						justifyContent="center"
						onPress={() => setIsHidden((current) => !current)}
						width={ACTION_SIZE}
					>
						<Icon
							color="textSecondary"
							icon={isHidden ? "Eye" : "EyeOff"}
							size={ACTION_ICON_SIZE}
							strokeWidth={ICON_STROKE_WIDTH}
						/>
					</TouchableOpacityBox>
				</Box>
			</Box>

			{isHidden ? null : categories.length === 0 ? (
				<Text color="textSecondary" fontWeight="regular" preset="body_14/20">
					Nenhum gasto neste período.
				</Text>
			) : (
				<Box alignItems="center" flexDirection="row" gap="s16">
					<PieChart
						data={pieData}
						donut
						innerRadius={CHART_INNER_RADIUS}
						isAnimated={false}
						radius={CHART_RADIUS}
						strokeColor={theme.colors.surface}
						strokeWidth={2}
					/>

					<Box flex={1} gap="s10">
						{categories.map((category) => (
							<Box
								alignItems="center"
								flexDirection="row"
								justifyContent="space-between"
								key={category.name}
							>
								<Box
									alignItems="center"
									flexDirection="row"
									flex={1}
									gap="s8"
									paddingRight="s8"
								>
									<Box
										borderRadius="s50"
										height={DOT_SIZE}
										style={{
											backgroundColor: getCategoryColor(
												category.name,
												colorScope,
											),
										}}
										width={DOT_SIZE}
									/>
									<Text
										color="textPrimary"
										fontWeight="regular"
										numberOfLines={1}
										preset="body_12/14"
										style={{ flex: 1 }}
									>
										{category.name}
									</Text>
								</Box>
								<Text
									color="textPrimary"
									fontWeight="bold"
									preset="body_12/14"
								>
									{showPercentages
										? formatPercentage(category.total, totalAmount)
										: formatCurrency(category.total)}
								</Text>
							</Box>
						))}
					</Box>
				</Box>
			)}
		</Box>
	);
});
