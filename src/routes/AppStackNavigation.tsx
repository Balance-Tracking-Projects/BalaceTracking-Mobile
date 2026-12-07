import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { ContaForm } from "@screens/ContaForm";
import { ConfirmTransaction } from "@screens/ConfirmTransaction";
import { ChangePassword } from "@screens/ChangePassword";
import { CreateCategory } from "@screens/CreateCategory";
import { DefaultMonthlyBudget } from "@screens/DefaultMonthlyBudget";
import { DeveloperOptions } from "@screens/DeveloperOptions";
import { Devices } from "@screens/Devices";
import { EnableBiometric } from "@screens/EnableBiometric";
import { EntrySummary } from "@screens/EntrySummary";
import { Finances } from "@screens/Finances";
import { ForceChangePassword } from "@screens/ForceChangePassword";
import { ManageCategories } from "@screens/ManageCategories";
import { Profile } from "@screens/Profile";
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
			<Screen
				name="forceChangePassword"
				component={ForceChangePassword}
				options={{ gestureEnabled: false }}
			/>
			<Screen name="enableBiometric" component={EnableBiometric} />
			<Screen name="registerFinancial" component={RegisterFinancial} />
			<Screen
				name="profile"
				component={Profile}
				options={{ gestureEnabled: true }}
			/>
			<Screen
				name="devices"
				component={Devices}
				options={{ gestureEnabled: true }}
			/>
			<Screen
				name="changePassword"
				component={ChangePassword}
				options={{ gestureEnabled: true }}
			/>
			<Screen
				name="finances"
				component={Finances}
				options={{ gestureEnabled: true }}
			/>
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
			<Screen
				name="defaultMonthlyBudget"
				component={DefaultMonthlyBudget}
				options={{ gestureEnabled: true }}
			/>
			<Screen
				name="developerOptions"
				component={DeveloperOptions}
				options={{ gestureEnabled: true }}
			/>
			<Screen
				name="entrySummary"
				component={EntrySummary}
				options={{ gestureEnabled: true }}
			/>
			<Screen
				name="confirmTransaction"
				component={ConfirmTransaction}
				options={{ gestureEnabled: true }}
			/>
		</Navigator>
	);
}
