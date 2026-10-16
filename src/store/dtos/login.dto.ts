import { TLogin } from "@store/types/TLogin";

export type TLoginDto = TLogin & {
	isSubmitting: boolean;
	errorMessage: string;
	skipBiometricPrompt: boolean;
	setEmail: (email: string) => void;
	setPassword: (password: string) => void;
	setIsSubmitting: (isSubmitting: boolean) => void;
	setErrorMessage: (errorMessage: string) => void;
	setSkipBiometricPrompt: (skipBiometricPrompt: boolean) => void;
	resetLogin: () => void;
};
