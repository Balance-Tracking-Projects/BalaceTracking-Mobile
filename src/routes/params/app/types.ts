import type { NavigatorScreenParams } from "@react-navigation/native";

export type AppTabParamList = {
	home: undefined;
};

export type AppStackParamList = {
	appTabNavigator: NavigatorScreenParams<AppTabParamList>;
	enableBiometric: undefined;
	registerFinancial: undefined;
	manageCategories: undefined;
	createCategory: undefined;
	createConta: undefined;
	editConta: {
		id: string;
	};
	setMonthlyBudget: {
		month: number;
		year: number;
		budget?: number;
	};
};
