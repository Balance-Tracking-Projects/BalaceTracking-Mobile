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
						"@utils": "./src/utils",
						"@hooks": "./src/hooks",
						"@domain": "./src/domain",
						"@global": "./src/global",
						"@routes": "./src/routes",
						"@services": "./src/services",
						"@sdks": "./src/sdks",
						"@store": "./src/store",
						assets: "./src/assets",
						config: "./src/config",
						components: "./src/components",
						screens: "./src/screens",
						theme: "./src/theme",
						utils: "./src/utils",
						hooks: "./src/hooks",
						domain: "./src/domain",
						global: "./src/global",
						routes: "./src/routes",
						services: "./src/services",
						sdks: "./src/sdks",
						store: "./src/store",
					},
				},
			],
			"react-native-reanimated/plugin",
		],
	};
};
