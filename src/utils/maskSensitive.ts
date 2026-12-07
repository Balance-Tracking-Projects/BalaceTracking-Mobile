const SENSITIVE_KEYS = [
	"password",
	"newPassword",
	"new_password",
	"senha",
	"email",
	"username",
	"token",
	"accessToken",
	"access_token",
	"refreshToken",
	"refresh_token",
	"authorization",
	"device_id",
	"deviceId",
] as const;

export function maskSensitive<T>(value: T): T {
	if (!value || typeof value !== "object") {
		return value;
	}

	if (Array.isArray(value)) {
		return value.map((item) => maskSensitive(item)) as T;
	}

	const cloned = { ...(value as Record<string, unknown>) };

	for (const key of Object.keys(cloned)) {
		const normalizedKey = key.toLowerCase();
		const isSensitive = SENSITIVE_KEYS.some(
			(sensitiveKey) => sensitiveKey.toLowerCase() === normalizedKey,
		);

		if (isSensitive) {
			cloned[key] = "***";
			continue;
		}

		cloned[key] = maskSensitive(cloned[key]);
	}

	return cloned as T;
}
