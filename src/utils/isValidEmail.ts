const EMAIL_PATTERN =
	/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;

export function isValidEmail(value: string): boolean {
	const email = value.trim();

	if (!email.includes("@")) {
		return false;
	}

	return EMAIL_PATTERN.test(email);
}
