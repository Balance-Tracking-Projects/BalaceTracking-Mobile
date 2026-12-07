import { memo } from "react";

import { icons, type IconName } from "./icons";
import { theme, type ThemeColors } from "@theme/theme";

const DEFAULT_SIZE = theme.spacing.s20;
const DEFAULT_STROKE_WIDTH = 2;

export type IconProps = {
	icon: IconName;
	color?: ThemeColors;
	size?: number;
	strokeWidth?: number;
};

export const Icon = memo(function Icon({
	icon,
	color = "textPrimary",
	size = DEFAULT_SIZE,
	strokeWidth = DEFAULT_STROKE_WIDTH,
}: IconProps) {
	const LucideIcon = icons[icon];

	return (
		<LucideIcon
			color={theme.colors[color]}
			size={size}
			strokeWidth={strokeWidth}
		/>
	);
});

export type { IconName };
