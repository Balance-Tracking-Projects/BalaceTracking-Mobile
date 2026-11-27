import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Application from "expo-application";
import * as Device from "expo-device";
import { Platform } from "react-native";

const DEVICE_ID_KEY = "@device_id";
const SIMULATOR_DEVICE_ID = "simulator-device-id";
const UNKNOWN_DEVICE_ID = "unknown-device-id";
/** Temporário para testes — remover antes de release. */
const FORCE_DEVICE_ID = "device_teste";

export async function getDeviceId(): Promise<string> {
	if (FORCE_DEVICE_ID) {
		return FORCE_DEVICE_ID;
	}

	try {
		const storedDeviceId = await AsyncStorage.getItem(DEVICE_ID_KEY);

		if (storedDeviceId) {
			return storedDeviceId;
		}

		const isSimulator = Device.isDevice === false;

		if (isSimulator) {
			await AsyncStorage.setItem(DEVICE_ID_KEY, SIMULATOR_DEVICE_ID);
			return SIMULATOR_DEVICE_ID;
		}

		let deviceId: string | null = null;

		if (Platform.OS === "ios") {
			deviceId = await Application.getIosIdForVendorAsync();
		} else {
			deviceId = Application.getAndroidId();
		}

		if (!deviceId) {
			throw new Error("Não foi possível obter o device ID");
		}

		await AsyncStorage.setItem(DEVICE_ID_KEY, deviceId);

		return deviceId;
	} catch {
		const isSimulator = Device.isDevice === false;

		if (isSimulator) {
			await AsyncStorage.setItem(DEVICE_ID_KEY, SIMULATOR_DEVICE_ID);
			return SIMULATOR_DEVICE_ID;
		}

		await AsyncStorage.setItem(DEVICE_ID_KEY, UNKNOWN_DEVICE_ID);
		return UNKNOWN_DEVICE_ID;
	}
}
