export type AuthRouteParams = {
	login: undefined;
	createAccount: undefined;
	forgotPassword: { email?: string } | undefined;
	developerOptions: undefined;
	unauthorizedDevice: { email: string; password: string };
};
