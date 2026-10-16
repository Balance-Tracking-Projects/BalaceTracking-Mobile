import { useNavigation } from "@react-navigation/native";
import { useEffect, useState } from "react";
import { Keyboard, Platform } from "react-native";

import { Box } from "@components/Box";
import { BrandLogo } from "@components/BrandLogo";
import { KeyboardCollapsible } from "@components/KeyboardCollapsible";
import { KeyboardScreen } from "@components/KeyboardScreen";
import { ProcessStatus } from "@components/ProcessStatus";
import { ScreenBackground } from "@components/ScreenBackground";
import { Text } from "@components/Text";
import { useLogin } from "@hooks/useLogin";
import type { TAuthStackNavigationProp } from "@routes/types";

import { LoginFooter } from "./components/LoginFooter";
import { LoginForm } from "./components/LoginForm";

const INTRO_MAX_WIDTH = 370;
const KEYBOARD_SHOW_EVENT =
	Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
const KEYBOARD_HIDE_EVENT =
	Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

export function Login() {
	const navigation = useNavigation<TAuthStackNavigationProp>();
	const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
	const {
		email,
		password,
		isSubmitting,
		errorMessage,
		canSubmit,
		isBiometricReady,
		showLoginForm,
		setEmail,
		setPassword,
		submit,
	} = useLogin();

	useEffect(() => {
		const showSubscription = Keyboard.addListener(KEYBOARD_SHOW_EVENT, () => {
			setIsKeyboardVisible(true);
		});
		const hideSubscription = Keyboard.addListener(KEYBOARD_HIDE_EVENT, () => {
			setIsKeyboardVisible(false);
		});

		return () => {
			showSubscription.remove();
			hideSubscription.remove();
		};
	}, []);

	if (isSubmitting || !isBiometricReady || !showLoginForm) {
		return (
			<ScreenBackground>
				<ProcessStatus variant="dark" />
			</ScreenBackground>
		);
	}

	return (
		<ScreenBackground>
			<KeyboardScreen
				testID="signin-keyboard-screen"
				footer={
					<LoginFooter
						canSubmit={canSubmit}
						isKeyboardVisible={isKeyboardVisible}
						isSubmitting={isSubmitting}
						onCreateAccount={() => navigation.navigate("createAccount")}
						onSubmit={submit}
					/>
				}
			>
				<Box
					flex={1}
					justifyContent="center"
					paddingHorizontal="s24"
					paddingTop="s32"
				>
					<KeyboardCollapsible>
						<Box gap="s20" paddingBottom="s20">
							<Box alignItems="center" flexDirection="row" gap="s12">
								<BrandLogo />
								<Box flex={1}>
									<Text color="white" fontWeight="bold" preset="headline_24/32">
										Balancio
									</Text>
								</Box>
							</Box>

							<Box maxWidth={INTRO_MAX_WIDTH}>
								<Text color="white" fontWeight="bold" preset="headline_24/32">
									Entre na sua conta
								</Text>
								<Text
									color="whiteMuted"
									fontWeight="regular"
									marginTop="s4"
									preset="body_14/20"
								>
									Acompanhe seus gastos em um só lugar.
								</Text>
							</Box>
						</Box>
					</KeyboardCollapsible>

					<LoginForm
						email={email}
						errorMessage={errorMessage}
						onChangeEmail={setEmail}
						onChangePassword={setPassword}
						password={password}
					/>
				</Box>
			</KeyboardScreen>
		</ScreenBackground>
	);
}
