import { create } from "zustand";

import { TLoginDto } from "@store/dtos/login.dto";
import { TLogin } from "@store/types/TLogin";

const INITIAL_LOGIN: TLogin = {
	email: "",
	password: "",
};

export const loginStore = create<TLoginDto>((set) => ({
	...INITIAL_LOGIN,
	isSubmitting: false,
	errorMessage: "",
	skipBiometricPrompt: false,
	setEmail: (email) =>
		set(() => ({ email: email.toLowerCase(), errorMessage: "" })),
	setPassword: (password) => set(() => ({ password, errorMessage: "" })),
	setIsSubmitting: (isSubmitting) => set(() => ({ isSubmitting })),
	setErrorMessage: (errorMessage) => set(() => ({ errorMessage })),
	setSkipBiometricPrompt: (skipBiometricPrompt) =>
		set(() => ({ skipBiometricPrompt })),
	resetLogin: () =>
		set(() => ({
			...INITIAL_LOGIN,
			isSubmitting: false,
			errorMessage: "",
			skipBiometricPrompt: false,
		})),
}));
