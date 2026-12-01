import { create } from "zustand";

import { capitalizePersonName } from "@utils/capitalizePersonName";
import { splitFullName } from "@utils/splitFullName";
import { TOpenAccountDto } from "@store/dtos/openAccount.dto";
import { TCreateAccount } from "@store/types/TCreateAccount";

const INITIAL_CREATE_ACCOUNT: TCreateAccount = {
	fullName: "",
	firstName: "",
	lastName: "",
	email: "",
	password: "",
	confirmPassword: "",
	stepIndex: 0,
};

export const openAccountStore = create<TOpenAccountDto>((set) => ({
	...INITIAL_CREATE_ACCOUNT,
	isSubmitting: false,
	errorMessage: "",
	resultStatus: "idle",
	resultMessage: "",
	setFullName: (fullName) => {
		const formattedName = capitalizePersonName(fullName);
		const { firstName, lastName } = splitFullName(formattedName);
		set(() => ({
			fullName: formattedName,
			firstName,
			lastName,
			errorMessage: "",
		}));
	},
	setEmail: (email) =>
		set(() => ({ email: email.toLowerCase(), errorMessage: "" })),
	setPassword: (password) => set(() => ({ password, errorMessage: "" })),
	setConfirmPassword: (confirmPassword) =>
		set(() => ({ confirmPassword, errorMessage: "" })),
	setStepIndex: (stepIndex) => set(() => ({ stepIndex, errorMessage: "" })),
	setIsSubmitting: (isSubmitting) => set(() => ({ isSubmitting })),
	setErrorMessage: (errorMessage) => set(() => ({ errorMessage })),
	setRegisterResult: (resultStatus, resultMessage) =>
		set(() => ({
			resultStatus,
			resultMessage,
			isSubmitting: false,
			errorMessage: "",
		})),
	resetCreateAccount: () =>
		set(() => ({
			...INITIAL_CREATE_ACCOUNT,
			isSubmitting: false,
			errorMessage: "",
			resultStatus: "idle",
			resultMessage: "",
		})),
}));
