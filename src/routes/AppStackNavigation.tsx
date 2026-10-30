import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { ContaForm } from "@screens/ContaForm";
import { CreateCategory } from "@screens/CreateCategory";
import { EnableBiometric } from "@screens/EnableBiometric";
import { ManageCategories } from "@screens/ManageCategories";
import { RegisterFinancial } from "@screens/RegisterFinancial";
import { SetMonthlyBudget } from "@screens/SetMonthlyBudget";
import { sessionStore } from "@store/sessionStore";

import { AppTabNavigation } from "./AppTabNavigation";
import type { AppStackParamList } from "./params/app/types";

const { Navigator, Screen } = createNativeStackNavigator<AppStackParamList>();

export function AppStackNavigation() {
	const initialAppRoute = sessionStore((state) => state.initialAppRoute);

	return (
		<Navigator
			initialRouteName={initialAppRoute}
			screenOptions={{
				headerShown: false,
				gestureEnabled: false,
			}}
		>
			<Screen name="appTabNavigator" component={AppTabNavigation} />
			<Screen name="enableBiometric" component={EnableBiometric} />
			<Screen name="registerFinancial" component={RegisterFinancial} />
			<Screen
				name="manageCategories"
				component={ManageCategories}
				options={{ gestureEnabled: true }}
			/>
			<Screen
				name="createCategory"
				component={CreateCategory}
				options={{ gestureEnabled: true }}
			/>
			<Screen
				name="createConta"
				component={ContaForm}
				options={{ gestureEnabled: true }}
			/>
			<Screen
				name="editConta"
				component={ContaForm}
				options={{ gestureEnabled: true }}
			/>
			<Screen
				name="setMonthlyBudget"
				component={SetMonthlyBudget}
				options={{ gestureEnabled: true }}
			/>
		</Navigator>
	);
}
