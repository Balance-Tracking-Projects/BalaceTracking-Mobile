import { ApiError } from "@domain/auth";

export { ApiError };

export type TagItem = {
	name: string;
	isDefault?: boolean;
};

export type CreateTagInput = {
	tag: string;
};

export type DeleteTagInput = {
	tag: string;
};

export type TagMutationResult = {
	message: string;
};

export type TagListResult = {
	tags: string[];
	message?: string;
};
