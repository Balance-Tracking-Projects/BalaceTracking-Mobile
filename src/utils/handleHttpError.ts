import { isUserFacingBackendMessage } from "@utils/requestError";

interface HandleHttpErrorParams {
	status?: number;
	message?: string;
}

export const SESSION_EXPIRED_USER_MESSAGE =
	"Por motivos de segurança você foi desconectado.";

export function resolveSessionExpiredMessage(backendMessage?: string): string {
	const trimmed = backendMessage?.trim();

	if (trimmed && isUserFacingBackendMessage(trimmed)) {
		return trimmed;
	}

	return SESSION_EXPIRED_USER_MESSAGE;
}

export function applySessionExpiredErrorMessage(
	error: { message?: string },
	backendMessage?: string,
): void {
	error.message = resolveSessionExpiredMessage(backendMessage);
}

export function handleHttpError({ status }: HandleHttpErrorParams): boolean {
	return status === 401 || status === 403;
}
