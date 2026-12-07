import type { AppInitialRoute } from "@store/sessionStore";
import { getIgnoreSalaryScreen } from "@utils/ignoreSalaryScreen";

/** Rota após login: troca obrigatória de senha tem prioridade máxima; depois biometria e salário. */
export function resolvePostAuthRoute(options: {
	askBiometric: boolean;
	hasSalary?: boolean;
	ignoreSalaryScreen?: boolean;
	requiresPasswordChange?: boolean;
}): AppInitialRoute {
	if (options.requiresPasswordChange) {
		return "forceChangePassword";
	}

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

/** Rota após auth consultando AsyncStorage de ignoreSalaryScreen. */
export async function resolvePostAuthRouteAsync(options: {
	askBiometric: boolean;
	hasSalary?: boolean;
	requiresPasswordChange?: boolean;
}): Promise<AppInitialRoute> {
	if (options.requiresPasswordChange) {
		return "forceChangePassword";
	}

	const ignoreSalaryScreen = await getIgnoreSalaryScreen();
	return resolvePostAuthRoute({ ...options, ignoreSalaryScreen });
}

export async function resolveRouteAfterBiometricAsync(
	hasSalary?: boolean,
): Promise<AppInitialRoute> {
	const ignoreSalaryScreen = await getIgnoreSalaryScreen();
	return resolveRouteAfterBiometric(hasSalary, ignoreSalaryScreen);
}
