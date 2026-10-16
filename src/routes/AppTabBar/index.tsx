import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Icon } from "@components/Icon";
import { tabPageStore } from "@store/tabPageStore";
import { theme } from "@theme/theme";

import { tabBarItems } from "./mapTabBar";

/** Margem lateral ~ Nubank (~8% de cada lado). */
const TAB_BAR_WIDTH_RATIO = 0.84;
const TAB_BAR_BOTTOM_GAP = theme.spacing.s12;
/** Mesmas dimensões do `ChatComposer` (pill do input). */
const BAR_ACTION_SIZE = theme.spacing.s40;
const BAR_MIN_HEIGHT = BAR_ACTION_SIZE + theme.spacing.s16;
const ICON_SIZE = theme.spacing.s20;
const ICON_STROKE_WIDTH = 2;

const $shadowStyle = {
	shadowColor: theme.colors.black,
	shadowOffset: { width: 0, height: 8 },
	shadowOpacity: 0.28,
	shadowRadius: 16,
	elevation: 12,
};

export function AppTabBar(_props?: BottomTabBarProps) {
	const { bottom } = useSafeAreaInsets();
	const { width: windowWidth } = useWindowDimensions();
	const tabBarWidth = Math.round(windowWidth * TAB_BAR_WIDTH_RATIO);
	const activePage = tabPageStore((state) => state.activePage);

	return (
		<Box
			alignItems="center"
			left={0}
			position="absolute"
			right={0}
			style={{ bottom: bottom + TAB_BAR_BOTTOM_GAP }}
		>
			<Box
				alignItems="center"
				alignSelf="center"
				backgroundColor="primary"
				borderRadius="s50"
				flexDirection="row"
				justifyContent="space-between"
				paddingHorizontal="s10"
				paddingVertical="s8"
				style={[{ minHeight: BAR_MIN_HEIGHT, width: tabBarWidth }, $shadowStyle]}
			>
				{tabBarItems.map((item) => {
					const isFocused = activePage === item.id;

					return (
						<TouchableOpacityBox
							accessibilityLabel={item.accessibilityLabel}
							accessibilityRole="button"
							accessibilityState={isFocused ? { selected: true } : {}}
							activeOpacity={0.85}
							alignItems="center"
							backgroundColor={isFocused ? "whiteSubtle" : "transparent"}
							borderRadius="s50"
							height={BAR_ACTION_SIZE}
							justifyContent="center"
							key={item.id}
							onPress={() => {
								tabPageStore.getState().requestPage(item.id);
							}}
							width={BAR_ACTION_SIZE}
						>
							<Icon
								color={isFocused ? "white" : "whiteMuted"}
								icon={item.icon}
								size={ICON_SIZE}
								strokeWidth={ICON_STROKE_WIDTH}
							/>
						</TouchableOpacityBox>
					);
				})}
			</Box>
		</Box>
	);
}
