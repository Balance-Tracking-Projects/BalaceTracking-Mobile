import { Box, ImageBox } from "@components/Box";

const LOGO_SIZE = 72;
const SHADOW_OFFSET = { width: 0, height: 10 };
const SHADOW_OPACITY = 0.24;
const SHADOW_RADIUS = 18;

export type BrandLogoProps = {
	size?: number;
};

export function BrandLogo({ size = LOGO_SIZE }: BrandLogoProps) {
	return (
		<Box
			borderRadius="s20"
			overflow="hidden"
			shadowColor="secondary"
			shadowOffset={SHADOW_OFFSET}
			shadowOpacity={SHADOW_OPACITY}
			shadowRadius={SHADOW_RADIUS}
		>
			<ImageBox
				accessibilityLabel="Símbolo do Balance Tracking"
				height={size}
				source={require("../../../assets/icon.png")}
				width={size}
			/>
		</Box>
	);
}
