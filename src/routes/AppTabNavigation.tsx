import {
	createBottomTabNavigator,
	type BottomTabBarProps,
} from "@react-navigation/bottom-tabs";

import { AppPager } from "./AppPager";
import type { AppTabParamList } from "./params/app/types";

const Tab = createBottomTabNavigator<AppTabParamList>();

function renderTabBar(_props: BottomTabBarProps) {
	return null;
}

export function AppTabNavigation() {
	return (
		<Tab.Navigator
			initialRouteName="home"
			screenOptions={{
				headerShown: false,
			}}
			tabBar={renderTabBar}
		>
			<Tab.Screen name="home" component={AppPager} />
		</Tab.Navigator>
	);
}
