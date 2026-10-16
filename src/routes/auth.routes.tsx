import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { CreateAccount } from "@screens/CreateAccount";
import { Login } from "@screens/Login";

import type { TAuthProps } from "./types";

const { Navigator, Screen } = createNativeStackNavigator<TAuthProps>();

export function AuthRoutes() {
	return (
		<Navigator
			initialRouteName="login"
			screenOptions={{
				headerShown: false,
				gestureEnabled: false,
			}}
		>
			<Screen name="login" component={Login} />
			<Screen name="createAccount" component={CreateAccount} />
		</Navigator>
	);
}
