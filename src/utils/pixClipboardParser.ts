import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Clipboard from "expo-clipboard";

export type DetectedPix = {
	raw: string;
	kind: "brcode" | "receipt" | "key";
	amount?: number;
	recipient?: string;
	key?: string;
	title: string;
	subtitle: string;
	draftMessage: string;
};

const PIX_BANNER_TITLE = "Anotar pix?";
const PIX_GUI = "br.gov.bcb.pix";
const DISMISSED_PIX_CLIPBOARD_KEY = "@dismissed_pix_clipboard_raw";
const PORTUGUESE_LOWERCASE_CONNECTORS = new Set([
	"da",
	"de",
	"do",
	"das",
	"dos",
	"e",
]);

let lastHandledClipboardRaw: string | null = null;

function parseEmvTlv(payload: string): Map<string, string> | null {
	const tags = new Map<string, string>();
	let index = 0;

	while (index < payload.length) {
		if (index + 4 > payload.length) {
			return null;
		}

		const id = payload.slice(index, index + 2);
		const lengthText = payload.slice(index + 2, index + 4);
		if (!/^\d{2}$/.test(id) || !/^\d{2}$/.test(lengthText)) {
			return null;
		}

		const length = Number(lengthText);
		const valueStart = index + 4;
		const valueEnd = valueStart + length;
		if (valueEnd > payload.length) {
			return null;
		}

		tags.set(id, payload.slice(valueStart, valueEnd));
		index = valueEnd;
	}

	return tags.size > 0 ? tags : null;
}

function formatPixAmount(amount: number): string {
	const rounded = Math.round(amount * 100) / 100;
	if (Number.isInteger(rounded)) {
		return String(rounded);
	}
	return rounded.toFixed(2).replace(".", ",");
}

function parseMonetaryString(raw: string): number | undefined {
	const cleaned = raw.trim();
	if (!cleaned) {
		return undefined;
	}

	let normalized = cleaned;
	if (cleaned.includes(",")) {
		normalized = cleaned.replace(/\./g, "").replace(",", ".");
	}

	const parsed = Number(normalized);
	return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function formatPixRecipientName(rawName: string): string | undefined {
	const collapsed = rawName.trim().replace(/\s+/g, " ");
	if (!collapsed || collapsed === "***" || collapsed === ".") {
		return undefined;
	}

	const words = collapsed.toLocaleLowerCase("pt-BR").split(" ");
	const formatted = words
		.map((word, idx) => {
			if (!word) {
				return "";
			}
			if (idx > 0 && PORTUGUESE_LOWERCASE_CONNECTORS.has(word)) {
				return word;
			}
			return `${word.charAt(0).toLocaleUpperCase("pt-BR")}${word.slice(1)}`;
		})
		.filter(Boolean)
		.join(" ");

	return formatted || undefined;
}

function isValidCpf(digits: string): boolean {
	if (!/^\d{11}$/.test(digits) || /^(\d)\1{10}$/.test(digits)) {
		return false;
	}

	let sum = 0;
	for (let i = 0; i < 9; i += 1) {
		sum += Number(digits[i]) * (10 - i);
	}
	let firstCheck = (sum * 10) % 11;
	if (firstCheck === 10) {
		firstCheck = 0;
	}
	if (firstCheck !== Number(digits[9])) {
		return false;
	}

	sum = 0;
	for (let i = 0; i < 10; i += 1) {
		sum += Number(digits[i]) * (11 - i);
	}
	let secondCheck = (sum * 10) % 11;
	if (secondCheck === 10) {
		secondCheck = 0;
	}
	return secondCheck === Number(digits[10]);
}

function isValidCnpj(digits: string): boolean {
	if (!/^\d{14}$/.test(digits) || /^(\d)\1{13}$/.test(digits)) {
		return false;
	}

	const weights1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
	const weights2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

	let sum = 0;
	for (let i = 0; i < 12; i += 1) {
		sum += Number(digits[i]) * weights1[i];
	}
	let mod = sum % 11;
	const firstCheck = mod < 2 ? 0 : 11 - mod;
	if (firstCheck !== Number(digits[12])) {
		return false;
	}

	sum = 0;
	for (let i = 0; i < 13; i += 1) {
		sum += Number(digits[i]) * weights2[i];
	}
	mod = sum % 11;
	const secondCheck = mod < 2 ? 0 : 11 - mod;
	return secondCheck === Number(digits[13]);
}

function parseBrCode(raw: string): DetectedPix | null {
	const compact = raw.replace(/[\r\n]+/g, "").trim();
	if (
		!compact.startsWith("000201") ||
		!compact.toLowerCase().includes(PIX_GUI)
	) {
		return null;
	}

	const rootTags = parseEmvTlv(compact);
	if (!rootTags || rootTags.get("00") !== "01") {
		return null;
	}

	const crc = rootTags.get("63");
	if (crc !== undefined && !/^[0-9a-fA-F]{4}$/.test(crc)) {
		return null;
	}

	let pixAccountSubtags: Map<string, string> | null = null;
	for (let idNum = 26; idNum <= 51; idNum += 1) {
		const tagValue = rootTags.get(String(idNum));
		if (!tagValue) {
			continue;
		}
		const nested = parseEmvTlv(tagValue);
		if (nested?.get("00")?.toLowerCase() === PIX_GUI) {
			pixAccountSubtags = nested;
			break;
		}
	}

	if (!pixAccountSubtags) {
		return null;
	}

	const rawAmount = rootTags.get("54");
	const amount = rawAmount ? parseMonetaryString(rawAmount) : undefined;
	const rawRecipient = rootTags.get("59");
	const recipient = rawRecipient
		? formatPixRecipientName(rawRecipient)
		: undefined;
	const key = pixAccountSubtags.get("01")?.trim() || undefined;

	let draftMessage = "Pix de ";
	let subtitle = "Código Pix detectado.";

	if (amount !== undefined && recipient) {
		const amountStr = formatPixAmount(amount);
		draftMessage = `Pix de ${amountStr} reais para ${recipient}`;
		subtitle = `${draftMessage}.`;
	} else if (amount !== undefined) {
		const amountStr = formatPixAmount(amount);
		draftMessage = `Pix de ${amountStr} reais`;
		subtitle = `${draftMessage}.`;
	} else if (recipient) {
		draftMessage = `Pix para ${recipient} de `;
		subtitle = `Pix para ${recipient}.`;
	}

	return {
		raw,
		kind: "brcode",
		amount,
		recipient,
		key,
		title: PIX_BANNER_TITLE,
		subtitle,
		draftMessage,
	};
}

function parsePixReceiptText(raw: string): DetectedPix | null {
	if (raw.length > 600 || !/\bpix\b/i.test(raw)) {
		return null;
	}

	const amountMatch =
		/R\$\s*([\d.]+,\d{2}|\d+(?:[.,]\d{1,2})?)/i.exec(raw) ??
		/\bde\s+([\d.]+,\d{2}|\d+(?:[.,]\d{1,2})?)\s*reais\b/i.exec(raw);

	const amount = amountMatch?.[1]
		? parseMonetaryString(amountMatch[1])
		: undefined;

	if (amount === undefined) {
		return null;
	}

	const recipientMatch =
		/(?:^|[\s,])(?:para|destinat[áa]rio:?|recebedor:?|favorecido:?)\s+([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s'.-]{1,60})/i.exec(
			raw,
		);

	let recipient: string | undefined;
	if (recipientMatch?.[1]) {
		const cleanedSegment = recipientMatch[1]
			.split(/[\r\n.,;!?]/)[0]
			?.replace(/\s+(?:em|no\s+dia|via|com|na|às)\b.*$/i, "");
		if (cleanedSegment) {
			recipient = formatPixRecipientName(cleanedSegment);
		}
	}

	const amountStr = formatPixAmount(amount);
	const draftMessage = recipient
		? `Pix de ${amountStr} reais para ${recipient}`
		: `Pix de ${amountStr} reais`;

	return {
		raw,
		kind: "receipt",
		amount,
		recipient,
		title: PIX_BANNER_TITLE,
		subtitle: `${draftMessage}.`,
		draftMessage,
	};
}

function parseStandalonePixKey(raw: string): DetectedPix | null {
	if (raw.length > 120 || /[\r\n]/.test(raw)) {
		return null;
	}

	let keyLabel: string | null = null;

	const cpfFormatted = /^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(raw);
	const cnpjFormatted = /^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/.test(raw);
	const digitsOnly = raw.replace(/\D/g, "");

	if (
		(cpfFormatted || /^\d{11}$/.test(raw)) &&
		isValidCpf(digitsOnly)
	) {
		keyLabel = "CPF";
	} else if (
		(cnpjFormatted || /^\d{14}$/.test(raw)) &&
		isValidCnpj(digitsOnly)
	) {
		keyLabel = "CNPJ";
	} else if (
		/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
			raw,
		)
	) {
		keyLabel = "chave aleatória";
	} else if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw)) {
		keyLabel = "e-mail";
	} else if (/^(?:\+55\s?)?(?:\(?\d{2}\)?\s?)9\d{4}-?\d{4}$/.test(raw)) {
		keyLabel = "telefone";
	}

	if (!keyLabel) {
		return null;
	}

	return {
		raw,
		kind: "key",
		key: raw,
		title: PIX_BANNER_TITLE,
		subtitle: `Chave Pix detectada (${keyLabel}).`,
		draftMessage: "Pix de ",
	};
}

export function parsePixFromClipboard(rawText: string): DetectedPix | null {
	const trimmed = rawText.trim();
	if (!trimmed) {
		return null;
	}

	return (
		parseBrCode(trimmed) ??
		parsePixReceiptText(trimmed) ??
		parseStandalonePixKey(trimmed)
	);
}

export async function markPixClipboardHandled(raw: string): Promise<void> {
	lastHandledClipboardRaw = raw;
	try {
		await AsyncStorage.setItem(DISMISSED_PIX_CLIPBOARD_KEY, raw);
	} catch {
		// Ignora falha ao persistir clipboard tratado.
	}
}

export async function readNewPixFromClipboard(): Promise<DetectedPix | null> {
	try {
		const hasString = await Clipboard.hasStringAsync();
		if (!hasString) {
			return null;
		}

		const text = await Clipboard.getStringAsync();
		const parsed = parsePixFromClipboard(text);
		if (!parsed) {
			return null;
		}

		if (lastHandledClipboardRaw === parsed.raw) {
			return null;
		}

		const stored = await AsyncStorage.getItem(DISMISSED_PIX_CLIPBOARD_KEY);
		if (stored === parsed.raw) {
			lastHandledClipboardRaw = parsed.raw;
			return null;
		}

		return parsed;
	} catch {
		return null;
	}
}
