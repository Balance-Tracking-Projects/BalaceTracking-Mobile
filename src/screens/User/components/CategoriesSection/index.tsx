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

/** @deprecated Preferências migraram para `User` (SettingsSection). Mantido por compat. */
export function CategoriesSection({
	errorMessage,
	onManageCategories,
}: CategoriesSectionProps) {
	return (
		<Box gap="s8">
			<Box
				backgroundColor="surface"
				borderColor="border"
				borderRadius="s16"
				borderWidth={1}
				overflow="hidden"
			>
				<TouchableOpacityBox
					accessibilityLabel="Gerenciar categorias"
					accessibilityRole="button"
					activeOpacity={0.85}
					alignItems="center"
					flexDirection="row"
					justifyContent="space-between"
					onPress={onManageCategories}
					paddingHorizontal="s16"
					paddingVertical="s14"
				>
					<Text color="textPrimary" fontWeight="medium" preset="body_14/20">
						Gerenciar categorias
					</Text>
					<Icon
						color="neutral__06"
						icon="ChevronRight"
						size={ROW_ICON_SIZE}
						strokeWidth={ICON_STROKE_WIDTH}
					/>
				</TouchableOpacityBox>
			</Box>

			{errorMessage ? (
				<Text color="error" fontWeight="medium" preset="body_12/14">
					{errorMessage}
				</Text>
			) : null}
		</Box>
	);
}
