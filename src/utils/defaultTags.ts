export type DefaultTag = {
	name: string;
	color: string;
};

function normalizeCategoryKey(name: string): string {
	return name
		.trim()
		.toLowerCase()
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "");
}

function hslToHex(hue: number, saturation: number, lightness: number): string {
	const s = saturation / 100;
	const l = lightness / 100;
	const c = (1 - Math.abs(2 * l - 1)) * s;
	const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
	const m = l - c / 2;

	let r = 0;
	let g = 0;
	let b = 0;

	if (hue < 60) {
		r = c;
		g = x;
	} else if (hue < 120) {
		r = x;
		g = c;
	} else if (hue < 180) {
		g = c;
		b = x;
	} else if (hue < 240) {
		g = x;
		b = c;
	} else if (hue < 300) {
		r = x;
		b = c;
	} else {
		r = c;
		b = x;
	}

	const toHex = (channel: number) =>
		Math.round((channel + m) * 255)
			.toString(16)
			.padStart(2, "0");

	return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

/**
 * Categorias padrão — cada uma com cor fixa e única (padrão do app).
 * Chat não usa essas cores.
 */
export const DEFAULT_TAGS: DefaultTag[] = [
	{ name: "Alimentação", color: "#74B387" },
	{ name: "Transporte", color: "#5C8EF0" },
	{ name: "Saúde", color: "#EE7773" },
	{ name: "Lazer", color: "#F6D27A" },
	{ name: "Moradia", color: "#9C27B0" },
	{ name: "Viagem", color: "#00BCD4" },
	{ name: "Compras", color: "#FF9800" },
	{ name: "Assinaturas", color: "#607D8B" },
	{ name: "Educação", color: "#009688" },
	{ name: "Contas", color: "#795548" },
	{ name: "Outros", color: "#9E9E9E" },
];

const DEFAULT_TAG_NAMES = new Set(
	DEFAULT_TAGS.map((tag) => normalizeCategoryKey(tag.name)),
);

const DEFAULT_COLOR_BY_KEY = new Map(
	DEFAULT_TAGS.map((tag) => [normalizeCategoryKey(tag.name), tag.color]),
);

const RESERVED_DEFAULT_COLORS = new Set(
	DEFAULT_TAGS.map((tag) => tag.color.toLowerCase()),
);

/**
 * Paleta só para categorias personalizadas — sem overlap com as padrão.
 * Ordem estável: nomes customizados ordenados recebem a próxima cor livre.
 */
const CUSTOM_CATEGORY_PALETTE = [
	"#5C6BC0",
	"#26A69A",
	"#AB47BC",
	"#42A5F5",
	"#EC407A",
	"#7E57C2",
	"#29B6F6",
	"#66BB6A",
	"#FFA726",
	"#8D6E63",
	"#26C6DA",
	"#D4E157",
	"#EF5350",
	"#5C6BC0",
	"#8D6E63",
	"#FF7043",
	"#78909C",
	"#43A047",
	"#3949AB",
	"#00897B",
	"#C0CA33",
	"#FB8C00",
	"#6D4C41",
	"#039BE5",
	"#8E24AA",
	"#F4511E",
	"#546E7A",
	"#7CB342",
	"#1E88E5",
	"#D81B60",
].filter((color, index, list) => {
	const key = color.toLowerCase();
	if (RESERVED_DEFAULT_COLORS.has(key)) {
		return false;
	}

	return list.findIndex((item) => item.toLowerCase() === key) === index;
});

export function isDefaultTagName(name: string): boolean {
	return DEFAULT_TAG_NAMES.has(normalizeCategoryKey(name));
}

export function getDefaultTagColor(name: string): string | undefined {
	return DEFAULT_COLOR_BY_KEY.get(normalizeCategoryKey(name));
}

/**
 * Mapa nome→cor único para o conjunto informado.
 * Padrões usam cor fixa; personalizadas recebem cores distintas sem repetir.
 */
export function buildCategoryColorMap(
	categoryNames: string[],
): Record<string, string> {
	const uniqueNames = [
		...new Set(
			categoryNames
				.map((name) => name.trim())
				.filter(Boolean),
		),
	];

	const map: Record<string, string> = {};
	const usedColors = new Set<string>();

	for (const name of uniqueNames) {
		const defaultColor = getDefaultTagColor(name);
		if (!defaultColor) {
			continue;
		}

		const key = normalizeCategoryKey(name);
		map[key] = defaultColor;
		usedColors.add(defaultColor.toLowerCase());
	}

	const customNames = uniqueNames
		.filter((name) => !isDefaultTagName(name))
		.sort((left, right) =>
			normalizeCategoryKey(left).localeCompare(normalizeCategoryKey(right)),
		);

	let paletteIndex = 0;

	for (const name of customNames) {
		const key = normalizeCategoryKey(name);
		let color: string | undefined;

		while (paletteIndex < CUSTOM_CATEGORY_PALETTE.length) {
			const candidate = CUSTOM_CATEGORY_PALETTE[paletteIndex];
			paletteIndex += 1;

			if (!usedColors.has(candidate.toLowerCase())) {
				color = candidate;
				break;
			}
		}

		if (!color) {
			let hue = (customNames.indexOf(name) * 47 + 19) % 360;
			let guard = 0;

			do {
				color = hslToHex(hue, 54, 46);
				hue = (hue + 11) % 360;
				guard += 1;
			} while (usedColors.has(color.toLowerCase()) && guard < 360);
		}

		map[key] = color;
		usedColors.add(color.toLowerCase());
	}

	return map;
}

const COLOR_MAP_CACHE = new WeakMap<string[], Record<string, string>>();
const DEFAULT_SCOPE_NAMES = DEFAULT_TAGS.map((tag) => tag.name);

/**
 * Cor estável da categoria. Passe `allCategoryNames` (todas as da tela/contexto)
 * para garantir que nenhuma cor se repita entre elas.
 */
export function getCategoryColor(
	name: string,
	allCategoryNames: string[] = [],
): string {
	const key = normalizeCategoryKey(name);

	if (!key) {
		return CUSTOM_CATEGORY_PALETTE[0] ?? "#9E9E9E";
	}

	if (allCategoryNames.length > 0) {
		let map = COLOR_MAP_CACHE.get(allCategoryNames);
		if (!map) {
			map = buildCategoryColorMap(allCategoryNames);
			COLOR_MAP_CACHE.set(allCategoryNames, map);
		}
		return (
			map[key] ??
			getDefaultTagColor(name) ??
			CUSTOM_CATEGORY_PALETTE[0] ??
			"#9E9E9E"
		);
	}

	const defaultColor = getDefaultTagColor(name);
	if (defaultColor) {
		return defaultColor;
	}

	const map = buildCategoryColorMap([name, ...DEFAULT_SCOPE_NAMES]);
	return (
		map[key] ??
		CUSTOM_CATEGORY_PALETTE[0] ??
		"#9E9E9E"
	);
}

/** Alias usado nas telas de tags — mesma regra de unicidade. */
export function getTagColor(
	name: string,
	allCategoryNames: string[] = [],
): string {
	return getCategoryColor(name, allCategoryNames);
}

export function splitCustomTags(apiTags: string[]): string[] {
	const seen = new Set<string>();

	return apiTags
		.map((tag) => tag.trim())
		.filter(Boolean)
		.filter((tag) => {
			const key = normalizeCategoryKey(tag);

			if (isDefaultTagName(tag) || seen.has(key)) {
				return false;
			}

			seen.add(key);
			return true;
		});
}

export function getVisibleDefaultTags(
	removedDefaultTags: string[],
): DefaultTag[] {
	const removed = new Set(
		removedDefaultTags
			.map((tag) => normalizeCategoryKey(tag))
			.filter(Boolean),
	);

	return DEFAULT_TAGS.filter(
		(tag) => !removed.has(normalizeCategoryKey(tag.name)),
	);
}

export function isRemovedDefaultTag(
	name: string,
	removedDefaultTags: string[],
): boolean {
	const key = normalizeCategoryKey(name);

	return removedDefaultTags.some(
		(tag) => normalizeCategoryKey(tag) === key,
	);
}
