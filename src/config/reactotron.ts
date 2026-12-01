import Reactotron from "reactotron-react-native";

if (__DEV__) {
	Reactotron.configure({
		name: "Balancio",
		// host: 'SEU_IP_LOCAL', // descomente e ajuste se necessário
	})
		.useReactNative({
			asyncStorage: true,
			networking: {
				ignoreUrls: /symbolicate/,
			},
			editor: true,
			overlay: true,
		})
		.connect();

	Reactotron.clear?.();

	console.tron = Reactotron;
}

declare global {
	interface Console {
		tron: typeof Reactotron;
	}
}

export default Reactotron;
