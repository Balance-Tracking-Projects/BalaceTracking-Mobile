import type { AppInitialRoute } from "@store/sessionStore";
import { getIgnoreSalaryScreen } from "@utils/ignoreSalaryScreen";

/** Rota após login: biometria (se pedida) tem prioridade; depois salário. */
export function resolvePostAuthRoute(options: {
	askBiometric: boolean;
	hasSalary?: boolean;
	ignoreSalaryScreen?: boolean;
}): AppInitialRoute {
	if (options.askBiometric) {
		return "enableBiometric";
	}

	if (options.hasSalary === false && options.ignoreSalaryScreen !== true) {
		return "registerFinancial";
	}

	return "appTabNavigator";
}

/** Rota após autorizar ou pular biometria. */
export function resolveRouteAfterBiometric(
	hasSalary?: boolean,
	ignoreSalaryScreen?: boolean,
): AppInitialRoute {
	if (hasSalary === false && ignoreSalaryScreen !== true) {
		return "registerFinancial";
	}

	return "appTabNavigator";
}

/** Resolve rota pós-auth consultando AsyncStorage de ignoreSalaryScreen. */
export async function resolvePostAuthRouteAsync(options: {
	askBiometric: boolean;
	hasSalary?: boolean;
}): Promise<AppInitialRoute> {
	const ignoreSalaryScreen = await getIgnoreSalaryScreen();
	return resolvePostAuthRoute({ ...options, ignoreSalaryScreen });
}

export async function resolveRouteAfterBiometricAsync(
	hasSalary?: boolean,
): Promise<AppInitialRoute> {
	const ignoreSalaryScreen = await getIgnoreSalaryScreen();
	return resolveRouteAfterBiometric(hasSalary, ignoreSalaryScreen);
}
