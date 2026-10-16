import { Box, TouchableOpacityBox } from "@components/Box";
import { Text } from "@components/Text";
import type { DefaultTag } from "@utils/defaultTags";
import { getTagColor } from "@utils/defaultTags";
import { theme } from "@theme/theme";

const CHIP_ICON_SIZE = theme.spacing.s8;

type CategoriesSectionProps = {
	defaultTags: DefaultTag[];
	customTags: string[];
	errorMessage?: string | null;
	onManageCategories: () => void;
};

type TagChipProps = {
	label: string;
	color: string;
};

function TagChip({ label, color }: TagChipProps) {
	return (
		<Box
			alignItems="center"
			backgroundColor="surfaceMuted"
			borderColor="border"
			borderRadius="s50"
			borderWidth={1}
			flexDirection="row"
			gap="s8"
			paddingHorizontal="s12"
			paddingVertical="s8"
		>
			<Box
				borderRadius="s50"
				height={CHIP_ICON_SIZE}
				style={{ backgroundColor: color }}
				width={CHIP_ICON_SIZE}
			/>
			<Text color="textPrimary" fontWeight="medium" preset="body_12/14">
				{label}
			</Text>
		</Box>
	);
}

export function CategoriesSection({
	defaultTags,
	customTags,
	errorMessage,
	onManageCategories,
}: CategoriesSectionProps) {
	const allCategoryNames = [
		...defaultTags.map((tag) => tag.name),
		...customTags,
	];

	return (
		<Box
			backgroundColor="surface"
			borderColor="border"
			borderRadius="s16"
			borderWidth={1}
			gap="s12"
			overflow="hidden"
			padding="s16"
		>
			<Box
				alignItems="center"
				flexDirection="row"
				justifyContent="space-between"
			>
				<Text color="textPrimary" fontWeight="bold" preset="body_12/14">
					CATEGORIAS
				</Text>
				<TouchableOpacityBox
					accessibilityLabel="Gerenciar categorias"
					accessibilityRole="button"
					onPress={onManageCategories}
				>
					<Text color="primary" fontWeight="semibold" preset="body_12/14">
						Gerenciar
					</Text>
				</TouchableOpacityBox>
			</Box>

			{defaultTags.length > 0 ? (
				<Box gap="s8">
					<Text color="neutral__06" fontWeight="semibold" preset="body_10/16">
						PADRÃO
					</Text>
					<Box flexDirection="row" flexWrap="wrap" gap="s8">
						{defaultTags.map((tag) => (
							<TagChip
								key={tag.name}
								color={getTagColor(tag.name, allCategoryNames)}
								label={tag.name}
							/>
						))}
					</Box>
				</Box>
			) : null}

			{customTags.length > 0 ? (
				<Box gap="s8">
					<Text color="neutral__06" fontWeight="semibold" preset="body_10/16">
						SUAS CATEGORIAS
					</Text>
					<Box flexDirection="row" flexWrap="wrap" gap="s8">
						{customTags.map((tag) => (
							<TagChip
								key={tag}
								color={getTagColor(tag, allCategoryNames)}
								label={tag}
							/>
						))}
					</Box>
				</Box>
			) : null}

			{errorMessage ? (
				<Text color="error" fontWeight="medium" preset="body_12/14">
					{errorMessage}
				</Text>
			) : null}
		</Box>
	);
}
