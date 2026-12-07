import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Application from "expo-application";
import * as Device from "expo-device";
import { Platform } from "react-native";

const DEVICE_ID_KEY = "@device_id";
const SIMULATOR_DEVICE_ID = "simulator-device-id";
const UNKNOWN_DEVICE_ID = "unknown-device-id";

let cachedDeviceId: string | null = null;
let inFlightDeviceId: Promise<string> | null = null;

async function resolveDeviceId(): Promise<string> {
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

export async function getDeviceId(): Promise<string> {
	if (cachedDeviceId) {
		return cachedDeviceId;
	}

	if (inFlightDeviceId) {
		return inFlightDeviceId;
	}

	inFlightDeviceId = resolveDeviceId()
		.then((id) => {
			cachedDeviceId = id;
			return id;
		})
		.finally(() => {
			inFlightDeviceId = null;
		});

	return inFlightDeviceId;
}
