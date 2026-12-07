import {
	type CompositeNavigationProp,
	type NavigatorScreenParams,
	type RouteProp,
} from "@react-navigation/native";
import type {
	BottomTabNavigationProp,
	BottomTabScreenProps,
} from "@react-navigation/bottom-tabs";
import type {
	NativeStackNavigationProp,
	NativeStackScreenProps,
} from "@react-navigation/native-stack";

import type { AppInitialRoute } from "@store/sessionStore";

import type { AppStackParamList, AppTabParamList } from "./params/app/types";
import type { AuthRouteParams } from "./params/auth/types";

export type { AppInitialRoute, AppStackParamList, AppTabParamList };

export type TAuthProps = AuthRouteParams;

/** @deprecated Prefer AppStackParamList — mantido para compatibilidade. */
export type TAppProps = AppStackParamList;

export type TAuthStackNavigationProp = NativeStackNavigationProp<TAuthProps>;
export type TAppStackNavigationProp =
	NativeStackNavigationProp<AppStackParamList>;

export type TAppTabNavigationProp = BottomTabNavigationProp<AppTabParamList>;

export type TAppTabCompositeNavigationProp = CompositeNavigationProp<
	BottomTabNavigationProp<AppTabParamList>,
	NativeStackNavigationProp<AppStackParamList>
>;

export type AuthScreenProps<RouteName extends keyof TAuthProps> =
	NativeStackScreenProps<TAuthProps, RouteName>;

export type AppScreenProps<RouteName extends keyof AppStackParamList> =
	NativeStackScreenProps<AppStackParamList, RouteName>;

export type AppTabScreenProps<RouteName extends keyof AppTabParamList> =
	BottomTabScreenProps<AppTabParamList, RouteName>;

export type AppTabNavigatorParams = NavigatorScreenParams<AppTabParamList>;

export type AuthRouteProp<RouteName extends keyof TAuthProps> = RouteProp<
	TAuthProps,
	RouteName
>;

export type AppRouteProp<RouteName extends keyof AppStackParamList> = RouteProp<
	AppStackParamList,
	RouteName
>;
