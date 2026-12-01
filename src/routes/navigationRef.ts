import {
	createNavigationContainerRef,
	type NavigationContainerRefWithCurrent,
} from "@react-navigation/native";

export const navigationRef: NavigationContainerRefWithCurrent<
	Record<string, unknown>
> = createNavigationContainerRef();

export function getCurrentRouteName(): string | undefined {
	if (!navigationRef.isReady()) {
		return undefined;
	}

	return navigationRef.getCurrentRoute()?.name;
}
