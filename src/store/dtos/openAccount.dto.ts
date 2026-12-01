import {
	type CreateAccountResultStatus,
	TCreateAccount,
} from "@store/types/TCreateAccount";

export type TOpenAccountDto = TCreateAccount & {
	isSubmitting: boolean;
	errorMessage: string;
	resultStatus: CreateAccountResultStatus;
	resultMessage: string;
	setFullName: (fullName: string) => void;
	setEmail: (email: string) => void;
	setPassword: (password: string) => void;
	setConfirmPassword: (confirmPassword: string) => void;
	setStepIndex: (stepIndex: number) => void;
	setIsSubmitting: (isSubmitting: boolean) => void;
	setErrorMessage: (errorMessage: string) => void;
	setRegisterResult: (
		status: CreateAccountResultStatus,
		message: string,
	) => void;
	resetCreateAccount: () => void;
};
