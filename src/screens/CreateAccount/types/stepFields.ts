import type { TextInputProps } from "react-native";

import type { CreateAccountStep } from "@store/types/TCreateAccount";

export type StepField = {
	subtitle: string;
	label: string;
	placeholder: string;
	autoCapitalize: TextInputProps["autoCapitalize"];
	autoComplete: TextInputProps["autoComplete"];
	textContentType: TextInputProps["textContentType"];
	secureTextEntry?: boolean;
	keyboardType?: TextInputProps["keyboardType"];
	autoCorrect?: boolean;
};

export const STEP_FIELDS: Record<CreateAccountStep, StepField> = {
	fullName: {
		subtitle: "Qual é o seu nome completo?",
		label: "Nome completo",
		placeholder: "Seu nome",
		autoCapitalize: "words",
		autoComplete: "name",
		textContentType: "name",
	},
	email: {
		subtitle: "Qual é o seu e-mail?",
		label: "E-MAIL",
		placeholder: "seu@email.com",
		autoCapitalize: "none",
		autoComplete: "email",
		textContentType: "emailAddress",
		keyboardType: "email-address",
		autoCorrect: false,
	},
	password: {
		subtitle: "Crie uma senha",
		label: "SENHA",
		placeholder: "********",
		autoCapitalize: "none",
		autoComplete: "new-password",
		textContentType: "newPassword",
		secureTextEntry: true,
		autoCorrect: false,
	},
	confirmPassword: {
		subtitle: "Confirme sua senha",
		label: "CONFIRMAR SENHA",
		placeholder: "********",
		autoCapitalize: "none",
		autoComplete: "new-password",
		textContentType: "newPassword",
		secureTextEntry: true,
		autoCorrect: false,
	},
};
