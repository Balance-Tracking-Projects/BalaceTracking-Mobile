import { NavigationContainer } from "@react-navigation/native";

import { sessionStore } from "@store/sessionStore";

import { AppStackNavigation } from "./AppStackNavigation";
import { AuthRoutes } from "./auth.routes";
import { navigationRef } from "./navigationRef";

export default function Routes() {
	const isAuthenticated = sessionStore((state) => state.isAuthenticated);

	return (
		<NavigationContainer ref={navigationRef}>
			{isAuthenticated ? <AppStackNavigation /> : <AuthRoutes />}
		</NavigationContainer>
	);
}
