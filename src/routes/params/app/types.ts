import type { NavigatorScreenParams } from "@react-navigation/native";

import type { MonthlyCostItem } from "@domain/chat";

export type AppTabParamList = {
	home: undefined;
};

export type AppStackParamList = {
	appTabNavigator: NavigatorScreenParams<AppTabParamList>;
	forceChangePassword: undefined;
	enableBiometric: undefined;
	registerFinancial: undefined;
	profile: undefined;
	devices: undefined;
	changePassword: undefined;
	finances: undefined;
	manageCategories: undefined;
	createCategory: undefined;
	createConta: undefined;
	editConta: {
		id: string;
	};
	entrySummary: {
		entry: MonthlyCostItem;
	};
	confirmTransaction: {
		entry: MonthlyCostItem;
		month: number;
		year: number;
	};
	setMonthlyBudget: {
		month: number;
		year: number;
		budget?: number;
	};
	defaultMonthlyBudget: undefined;
	developerOptions: undefined;
};
