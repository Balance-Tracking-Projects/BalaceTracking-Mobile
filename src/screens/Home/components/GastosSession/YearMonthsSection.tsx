import { memo } from "react";

import { Box } from "@components/Box";
import { Text } from "@components/Text";
import type { AnnualMonthSpend } from "@domain/chat";
import { theme } from "@theme/theme";

type YearMonthsSectionProps = {
	months: AnnualMonthSpend[];
	formatCurrency: (value: number) => string;
};

export const YearMonthsSection = memo(function YearMonthsSection({
	months,
	formatCurrency,
}: YearMonthsSectionProps) {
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
			<Text
				color="textPrimary"
				fontWeight="bold"
				marginBottom="s16"
				preset="body_12/14"
			>
				POR MÊS
			</Text>

			{months.length === 0 ? (
				<Text color="textSecondary" fontWeight="regular" preset="body_14/20">
					Nenhum gasto neste período.
				</Text>
			) : (
				<Box gap="s12">
					{months.map((month) => (
						<Box
							alignItems="center"
							flexDirection="row"
							justifyContent="space-between"
							key={month.key}
						>
							<Text color="textPrimary" fontWeight="semibold" preset="body_14/20">
								{month.label}
							</Text>
							<Text color="textPrimary" fontWeight="bold" preset="body_14/20">
								{formatCurrency(month.amount)}
							</Text>
						</Box>
					))}
				</Box>
			)}
		</Box>
	);
});
