import { memo, useMemo, useState } from "react";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Icon } from "@components/Icon";
import { Text } from "@components/Text";
import type { CostCategorySummary } from "@hooks/useCosts";
import { tagStore } from "@store/tagStore";
import { theme } from "@theme/theme";
import {
	DEFAULT_TAGS,
	getCategoryColor,
	splitCustomTags,
} from "@utils/defaultTags";

const DOT_SIZE = theme.spacing.s10;
const ACTION_SIZE = theme.spacing.s28;
const ACTION_ICON_SIZE = theme.spacing.s14;
const ICON_STROKE_WIDTH = 2;
const TOP_LIMIT = 3;

type CategoryRankSectionProps = {
	categories: CostCategorySummary[];
	formatCurrency: (value: number) => string;
	onAddCategory?: () => void;
};

export const CategoryRankSection = memo(function CategoryRankSection({
	categories,
	formatCurrency,
	onAddCategory,
}: CategoryRankSectionProps) {
	const [isHidden, setIsHidden] = useState(false);
	const apiTags = tagStore((state) => state.tags);
	const colorScope = useMemo(
		() => [
			...DEFAULT_TAGS.map((tag) => tag.name),
			...splitCustomTags(apiTags),
			...categories.map((category) => category.name),
		],
		[apiTags, categories],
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
					GASTOS POR CATEGORIA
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
							isHidden
								? "Mostrar gastos por categoria"
								: "Ocultar gastos por categoria"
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
				<Box gap="s16">
					{categories.map((category) => (
						<Box gap="s8" key={category.name}>
							<Box
								alignItems="center"
								flexDirection="row"
								justifyContent="space-between"
							>
								<Box alignItems="center" flexDirection="row" gap="s8">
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
										fontWeight="semibold"
										preset="body_14/20"
									>
										{category.name}
									</Text>
								</Box>
								<Text color="textPrimary" fontWeight="bold" preset="body_14/20">
									{formatCurrency(category.total)}
								</Text>
							</Box>

							{category.items.slice(0, TOP_LIMIT).map((item, index) => (
								<Box
									alignItems="center"
									flexDirection="row"
									justifyContent="space-between"
									key={`${item.id ?? item.title}-${index}`}
									paddingLeft="s18"
								>
									<Text
										color="textSecondary"
										fontWeight="regular"
										numberOfLines={1}
										preset="body_12/14"
										style={{ flex: 1, paddingRight: theme.spacing.s8 }}
									>
										{index + 1}. {item.title}
									</Text>
									<Text
										color="textSecondary"
										fontWeight="medium"
										preset="body_12/14"
									>
										{formatCurrency(item.price)}
									</Text>
								</Box>
							))}
						</Box>
					))}
				</Box>
			)}
		</Box>
	);
});
