import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { CreateAccount } from "@screens/CreateAccount";
import { DeveloperOptions } from "@screens/DeveloperOptions";
import { ForgotPassword } from "@screens/ForgotPassword";
import { Login } from "@screens/Login";
import { UnauthorizedDevice } from "@screens/UnauthorizedDevice";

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
			<Screen
				name="forgotPassword"
				component={ForgotPassword}
				options={{ gestureEnabled: true }}
			/>
			<Screen
				name="developerOptions"
				component={DeveloperOptions}
				options={{ gestureEnabled: true }}
			/>
			<Screen
				name="unauthorizedDevice"
				component={UnauthorizedDevice}
				options={{ gestureEnabled: true }}
			/>
		</Navigator>
	);
}
