import { create } from "zustand";

import type { Customer } from "@domain/auth";
import { splitFullName } from "@utils/splitFullName";

type TUserStore = {
	id: string;
	name: string;
	email: string;
	firstName: string;
	hasSalary?: boolean;
	salary?: number;
	balance?: number;
	setUser: (customer: Customer) => void;
	setFirstName: (firstName: string) => void;
	setHasSalary: (hasSalary: boolean) => void;
	setFinancial: (salary: number, balance: number) => void;
	clearUser: () => void;
};

const INITIAL_USER = {
	id: "",
	name: "",
	email: "",
	firstName: "",
	hasSalary: undefined as boolean | undefined,
	salary: undefined as number | undefined,
	balance: undefined as number | undefined,
};

export const userStore = create<TUserStore>((set) => ({
	...INITIAL_USER,
	setUser: (customer) => {
		const { firstName } = splitFullName(customer.name);

		set(() => ({
			id: customer.id,
			name: customer.name,
			email: customer.email,
			firstName,
			hasSalary: customer.hasSalary,
			salary: customer.salary,
			balance: customer.balance,
		}));
	},
	setFirstName: (firstName) => set(() => ({ firstName: firstName.trim() })),
	setHasSalary: (hasSalary) => set(() => ({ hasSalary })),
	setFinancial: (salary, balance) =>
		set(() => ({
			salary,
			balance,
			hasSalary: true,
		})),
	clearUser: () => set(() => ({ ...INITIAL_USER })),
}));
