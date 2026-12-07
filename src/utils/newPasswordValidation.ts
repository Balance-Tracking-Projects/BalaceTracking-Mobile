import {
	getPasswordRules,
	isValidPassword,
	type PasswordRule,
} from "@utils/passwordRules";

export const MAX_NEW_PASSWORD_LENGTH = 72;
export const MAX_RESET_EMAIL_LENGTH = 254;
export const ACCESS_CODE_LENGTH = 6;

export type NewPasswordValidationResult = {
	isValid: boolean;
	passwordError: string;
	confirmError: string;
	passwordRules: PasswordRule[];
};

export function validateNewPasswordChange(
	newPassword: string,
	confirmPassword: string,
): NewPasswordValidationResult {
	const passwordRules = getPasswordRules(newPassword);

	const passwordError =
		newPassword.length > MAX_NEW_PASSWORD_LENGTH
			? `A senha deve ter no máximo ${MAX_NEW_PASSWORD_LENGTH} caracteres.`
			: "";

	const confirmError =
		confirmPassword.length > 0 && newPassword !== confirmPassword
			? "As senhas não coincidem."
			: "";

	const isValid =
		isValidPassword(newPassword) &&
		newPassword.length <= MAX_NEW_PASSWORD_LENGTH &&
		confirmPassword === newPassword;

	return {
		isValid,
		passwordError,
		confirmError,
		passwordRules,
	};
}

export function sanitizeAccessCode(value: string): string {
	return value.replace(/\D/g, "").slice(0, ACCESS_CODE_LENGTH);
}
