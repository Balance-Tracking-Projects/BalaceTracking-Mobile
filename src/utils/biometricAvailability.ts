import * as LocalAuthentication from "expo-local-authentication";

export async function canUseBiometrics(): Promise<boolean> {
	try {
		const hasHardware = await LocalAuthentication.hasHardwareAsync();
		const isEnrolled = await LocalAuthentication.isEnrolledAsync();
		return hasHardware && isEnrolled;
	} catch {
		return false;
	}
}
