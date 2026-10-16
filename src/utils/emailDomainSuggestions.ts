export const COMMON_EMAIL_DOMAINS = [
	"gmail.com",
	"icloud.com",
	"outlook.com",
	"hotmail.com",
	"yahoo.com",
	"live.com",
	"aol.com",
	"msn.com",
	"ymail.com",
] as const;

export function getEmailDomainSuggestions(email: string): string[] {
	const atIndex = email.indexOf("@");

	if (atIndex < 0) {
		return [];
	}

	const localPart = email.slice(0, atIndex).trim();

	if (localPart.length === 0) {
		return [];
	}

	const domainPart = email.slice(atIndex + 1).toLowerCase();

	if (COMMON_EMAIL_DOMAINS.some((domain) => domain === domainPart)) {
		return [];
	}

	return COMMON_EMAIL_DOMAINS.filter((domain) =>
		domain.startsWith(domainPart),
	);
}

export function applyEmailDomain(email: string, domain: string): string {
	const atIndex = email.indexOf("@");
	const localPart = (atIndex >= 0 ? email.slice(0, atIndex) : email).trim();

	return `${localPart}@${domain}`;
}
