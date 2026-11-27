import { Box, TouchableOpacityBox } from "@components/Box";
import { Icon } from "@components/Icon";
import { Text } from "@components/Text";
import { theme } from "@theme/theme";

const ROW_ICON_SIZE = theme.spacing.s16;
const ICON_STROKE_WIDTH = 2;

type CategoriesSectionProps = {
	errorMessage?: string | null;
	onManageCategories: () => void;
};

export function CategoriesSection({
	errorMessage,
	onManageCategories,
}: CategoriesSectionProps) {
	return (
		<Box gap="s8">
			<TouchableOpacityBox
				accessibilityLabel="Gerenciar categorias"
				accessibilityRole="button"
				activeOpacity={0.85}
				alignItems="center"
				backgroundColor="surface"
				borderColor="border"
				borderRadius="s20"
				borderWidth={1}
				flexDirection="row"
				justifyContent="space-between"
				onPress={onManageCategories}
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
				<Text color="textPrimary" fontWeight="medium" preset="body_14/20">
					Gerenciar categorias
				</Text>
				<Icon
					color="textSecondary"
					icon="ChevronRight"
					size={ROW_ICON_SIZE}
					strokeWidth={ICON_STROKE_WIDTH}
				/>
			</TouchableOpacityBox>

			{errorMessage ? (
				<Text color="error" fontWeight="medium" preset="body_12/14">
					{errorMessage}
				</Text>
			) : null}
		</Box>
	);
}
