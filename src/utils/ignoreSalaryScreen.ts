import AsyncStorage from "@react-native-async-storage/async-storage";

const IGNORE_SALARY_SCREEN_KEY = "@ignore_salary_screen";

export async function getIgnoreSalaryScreen(): Promise<boolean> {
	try {
		const value = await AsyncStorage.getItem(IGNORE_SALARY_SCREEN_KEY);
		return value === "true";
	} catch {
		return false;
	}
}

export async function setIgnoreSalaryScreen(ignore: boolean): Promise<void> {
	await AsyncStorage.setItem(
		IGNORE_SALARY_SCREEN_KEY,
		ignore ? "true" : "false",
	);
}
