import { Box } from "@components/Box";
import { Icon } from "@components/Icon";
import { Text } from "@components/Text";
import { theme } from "@theme/theme";
import type { PasswordRule } from "@utils/passwordRules";

const ICON_SIZE = theme.spacing.s16;
const ICON_STROKE_WIDTH = 2.2;

type PasswordRulesListProps = {
	rules: PasswordRule[];
};

export function PasswordRulesList({ rules }: PasswordRulesListProps) {
	return (
		<Box gap="s8" marginTop="s16">
			{rules.map((rule) => (
				<Box alignItems="center" flexDirection="row" gap="s8" key={rule.id}>
					<Icon
						color={rule.met ? "success" : "neutral__06"}
						icon={rule.met ? "Check" : "Circle"}
						size={ICON_SIZE}
						strokeWidth={ICON_STROKE_WIDTH}
					/>
					<Text
						color={rule.met ? "success" : "textSecondary"}
						fontWeight="medium"
						preset="body_12/16"
					>
						{rule.label}
					</Text>
				</Box>
			))}
		</Box>
	);
}
