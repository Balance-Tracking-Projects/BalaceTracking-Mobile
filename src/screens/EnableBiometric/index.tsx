import { useNavigation } from "@react-navigation/native";

import { Box } from "@components/Box";
import { Button } from "@components/Button";
import { KeyboardScreen } from "@components/KeyboardScreen";
import { ScreenBackground } from "@components/ScreenBackground";
import { Text } from "@components/Text";
import { useEnableBiometric } from "@hooks/useEnableBiometric";
import type { TAppStackNavigationProp } from "@routes/types";

export function EnableBiometric() {
	const navigation = useNavigation<TAppStackNavigationProp>();
	const { isSubmitting, errorMessage, enable, skip } = useEnableBiometric({
		onComplete: (nextRoute) => {
			if (nextRoute === "appTabNavigator") {
				navigation.replace("appTabNavigator", { screen: "home" });
				return;
			}
			navigation.replace(nextRoute);
		},
	});

	return (
		<ScreenBackground>
			<KeyboardScreen
				testID="enable-biometric-keyboard-screen"
				footer={
					<Box gap="s12" paddingHorizontal="s24" paddingTop="s16">
						<Button
							disabled={isSubmitting}
							onPress={enable}
							title="Ativar biometria"
						/>
						<Button
							disabled={isSubmitting}
							onPress={skip}
							title="Agora não"
							variant="createAccount"
						/>
					</Box>
				}
			>
				<Box
					flex={1}
					justifyContent="center"
					paddingHorizontal="s24"
					paddingTop="s32"
				>
					<Text color="white" fontWeight="bold" preset="headline_24/32">
						Ativar login com biometria?
					</Text>
					<Text
						color="whiteMuted"
						fontWeight="regular"
						marginTop="s12"
						preset="body_14/20"
					>
						Use Face ID ou digital para entrar mais rápido da próxima vez.
					</Text>
					{errorMessage ? (
						<Text
							color="error"
							fontWeight="medium"
							marginTop="s16"
							preset="body_12/16"
						>
							{errorMessage}
						</Text>
					) : null}
				</Box>
			</KeyboardScreen>
		</ScreenBackground>
	);
}
