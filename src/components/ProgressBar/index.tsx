import { Box } from "@components/Box";
import { theme } from "@theme/theme";

const PROGRESS_HEIGHT = theme.spacing.s6;

type ProgressBarProps = {
	current: number;
	total: number;
};

export function ProgressBar({ current, total }: ProgressBarProps) {
	const filled = Math.min(current + 1, total);
	const remaining = Math.max(total - filled, 0);

	return (
		<Box
			backgroundColor="border"
			borderRadius="s8"
			flexDirection="row"
			height={PROGRESS_HEIGHT}
			overflow="hidden"
			width="100%"
		>
			<Box backgroundColor="primary" flex={filled} />
			{remaining > 0 ? <Box flex={remaining} /> : null}
		</Box>
	);
}
