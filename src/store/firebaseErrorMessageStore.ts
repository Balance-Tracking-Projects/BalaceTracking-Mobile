export type FirebaseErrorMessageData = {
	version?: string;
	functionName?: string;
	requestData?: unknown;
	baseURL?: string;
	requestMethod?: string;
	status?: number;
	errorMessage?: string;
};

type FirebaseErrorMessageState = {
	firebaseErrorMessage: FirebaseErrorMessageData | null;
	setFirebaseErrorMessage: (
		data: Partial<FirebaseErrorMessageData> | null,
	) => void;
	getState: () => FirebaseErrorMessageState;
};

function createFirebaseErrorMessageStore(): FirebaseErrorMessageState {
	const store: FirebaseErrorMessageState = {
		firebaseErrorMessage: null,
		setFirebaseErrorMessage: (data) => {
			store.firebaseErrorMessage = data
				? {
						...store.firebaseErrorMessage,
						...data,
					}
				: null;
		},
		getState: () => store,
	};

	return store;
}

export const firebaseErrorMessageStore = createFirebaseErrorMessageStore();
