import { create } from "zustand";

type TSessionCredentialsStore = {
	email: string;
	password: string;
	setCredentials: (email: string, password: string) => void;
	clear: () => void;
};

export const sessionCredentialsStore = create<TSessionCredentialsStore>(
	(set) => ({
		email: "",
		password: "",
		setCredentials: (email, password) =>
			set(() => ({
				email: email.trim().toLowerCase(),
				password,
			})),
		clear: () => set(() => ({ email: "", password: "" })),
	}),
);
