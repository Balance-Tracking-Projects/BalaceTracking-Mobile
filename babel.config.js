module.exports = function (api) {
	api.cache(true);
	return {
		presets: ["babel-preset-expo"],
		plugins: [
			[
				"module-resolver",
				{
					root: ["./src"],
					extensions: [
						".ios.js",
						".android.js",
						".js",
						".ts",
						".tsx",
						".json",
					],
					alias: {
						"@": "./src",
						"@assets": "./src/assets",
						"@config": "./src/config",
						"@components": "./src/components",
						"@screens": "./src/screens",
						"@theme": "./src/theme",
						assets: "./src/assets",
						config: "./src/config",
						components: "./src/components",
						screens: "./src/screens",
						theme: "./src/theme",
					},
				},
			],
			"react-native-reanimated/plugin",
		],
	};
};
