import type { AppInitialRoute } from "@store/sessionStore";

/** Rota após login: biometria (se pedida) tem prioridade; depois salário. */
export function resolvePostAuthRoute(options: {
	askBiometric: boolean;
	hasSalary?: boolean;
}): AppInitialRoute {
	if (options.askBiometric) {
		return "enableBiometric";
	}

	if (options.hasSalary === false) {
		return "registerFinancial";
	}

	return "appTabNavigator";
}

/** Rota após autorizar ou pular biometria. */
export function resolveRouteAfterBiometric(
	hasSalary?: boolean,
): AppInitialRoute {
	if (hasSalary === false) {
		return "registerFinancial";
	}

	return "appTabNavigator";
}
