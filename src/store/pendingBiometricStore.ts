import { create } from "zustand";

type TPendingBiometricStore = {
	email: string;
	password: string;
	setPending: (email: string, password: string) => void;
	clearPending: () => void;
};

export const pendingBiometricStore = create<TPendingBiometricStore>((set) => ({
	email: "",
	password: "",
	setPending: (email, password) => set(() => ({ email, password })),
	clearPending: () => set(() => ({ email: "", password: "" })),
}));
