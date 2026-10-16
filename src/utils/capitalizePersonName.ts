export function capitalizePersonName(value: string): string {
	return value.replace(
		/(^|\s)(\S)/g,
		(_match, boundary: string, character: string) =>
			`${boundary}${character.toLocaleUpperCase("pt-BR")}`,
	);
}
