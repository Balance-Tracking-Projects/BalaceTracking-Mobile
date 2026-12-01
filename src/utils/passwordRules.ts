const MIN_PASSWORD_LENGTH = 8;
const HAS_UPPERCASE = /[A-ZÀ-Ý]/;
const HAS_NUMBER = /\d/;
const HAS_SPECIAL = /[^A-Za-zÀ-ÿ0-9\s]/;

export type PasswordRuleId =
	| "minLength"
	| "uppercase"
	| "number"
	| "special";

export type PasswordRule = {
	id: PasswordRuleId;
	label: string;
	met: boolean;
};

export function getPasswordRules(password: string): PasswordRule[] {
	return [
		{
			id: "minLength",
			label: "Mínimo 8 caracteres",
			met: password.length >= MIN_PASSWORD_LENGTH,
		},
		{
			id: "uppercase",
			label: "Letra maiúscula",
			met: HAS_UPPERCASE.test(password),
		},
		{
			id: "number",
			label: "Um número",
			met: HAS_NUMBER.test(password),
		},
		{
			id: "special",
			label: "Um caractere especial",
			met: HAS_SPECIAL.test(password),
		},
	];
}

export function isValidPassword(password: string): boolean {
	return getPasswordRules(password).every((rule) => rule.met);
}
