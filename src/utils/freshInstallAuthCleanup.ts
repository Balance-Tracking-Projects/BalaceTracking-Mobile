import AsyncStorage from "@react-native-async-storage/async-storage";

import { setAccessToken } from "@services/api";
import { loginStore } from "@store/loginStore";
import { pendingBiometricStore } from "@store/pendingBiometricStore";
import { sessionStore } from "@store/sessionStore";
import { biometricStorage } from "@utils/biometricStorage";
import { lastLoginEmailStorage } from "@utils/lastLoginEmailStorage";

const INSTALL_MARKER_KEY = "@app_install_marker";

/**
 * AsyncStorage é apagado na desinstalação; SecureStore (Keychain) no iOS pode
 * persistir. Na primeira abertura após reinstalar, limpamos credenciais
 * residuais do Keychain.
 */
export async function ensureFreshInstallAuthCleanup(): Promise<void> {
	const installMarker = await AsyncStorage.getItem(INSTALL_MARKER_KEY);

	if (installMarker) {
		return;
	}

	await biometricStorage.wipeAll();
	await lastLoginEmailStorage.clear();

	setAccessToken(null);
	loginStore.getState().resetLogin();
	pendingBiometricStore.getState().clearPending();
	sessionStore.getState().signOut();

	await AsyncStorage.setItem(INSTALL_MARKER_KEY, String(Date.now()));
}
