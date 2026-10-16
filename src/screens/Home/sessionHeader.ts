import { theme } from "@theme/theme";

/** Altura da faixa de header das sessões Home / Gastos (abaixo do safe area). */
export const SESSION_HEADER_CONTENT_HEIGHT = theme.spacing.s40;
export const SESSION_HEADER_PADDING_TOP = theme.spacing.s8;
export const SESSION_HEADER_PADDING_BOTTOM = theme.spacing.s16;
export const SESSION_HEADER_HEIGHT =
	SESSION_HEADER_PADDING_TOP +
	SESSION_HEADER_CONTENT_HEIGHT +
	SESSION_HEADER_PADDING_BOTTOM;
