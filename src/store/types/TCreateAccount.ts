export const CREATE_ACCOUNT_STEPS = [
	"fullName",
	"email",
	"password",
	"confirmPassword",
] as const;

export type CreateAccountStep = (typeof CREATE_ACCOUNT_STEPS)[number];

export type CreateAccountResultStatus = "idle" | "success" | "error";

export type TCreateAccount = {
	fullName: string;
	firstName: string;
	lastName: string;
	email: string;
	password: string;
	confirmPassword: string;
	stepIndex: number;
};
