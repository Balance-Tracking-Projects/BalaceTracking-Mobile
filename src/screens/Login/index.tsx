import { useNavigation } from "@react-navigation/native";
import { useEffect, useState } from "react";
import { Keyboard, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Box, TouchableOpacityBox } from "@components/Box";
import { BrandLogo } from "@components/BrandLogo";
import { Icon } from "@components/Icon";
import { KeyboardCollapsible } from "@components/KeyboardCollapsible";
import { KeyboardScreen } from "@components/KeyboardScreen";
import { ProcessStatus } from "@components/ProcessStatus";
import { ScreenBackground } from "@components/ScreenBackground";
import { Text } from "@components/Text";
import { useLogin } from "@hooks/useLogin";
import type { TAuthStackNavigationProp } from "@routes/types";
import { theme } from "@theme/theme";

import { LoginFooter } from "./components/LoginFooter";
import { LoginForm } from "./components/LoginForm";

const INTRO_MAX_WIDTH = 370;
const HEADER_ACTION_SIZE = theme.spacing.s40;
const ICON_STROKE = 2;
const KEYBOARD_SHOW_EVENT =
	Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
const KEYBOARD_HIDE_EVENT =
	Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

export function Login() {
	const navigation = useNavigation<TAuthStackNavigationProp>();
	const insets = useSafeAreaInsets();
	const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
	const {
		email,
		password,
		isSubmitting,
		errorMessage,
		canSubmit,
		isBiometricReady,
		isBiometricEnabled,
		showLoginForm,
		setEmail,
		setPassword,
		submit,
		performBiometricLogin,
	} = useLogin({
		onUnauthorizedDevice: (credentials) => {
			navigation.navigate("unauthorizedDevice", credentials);
		},
	});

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
			<Box
				alignItems="flex-end"
				paddingHorizontal="s20"
				style={{ paddingTop: Math.max(insets.top, theme.spacing.s8) }}
			>
				<TouchableOpacityBox
					accessibilityLabel="Opções de desenvolvedor"
					accessibilityRole="button"
					alignItems="center"
					backgroundColor="whiteSubtle"
					borderRadius="s50"
					height={HEADER_ACTION_SIZE}
					justifyContent="center"
					onPress={() => navigation.navigate("developerOptions")}
					width={HEADER_ACTION_SIZE}
				>
					<Icon
						color="white"
						icon="Settings"
						size={20}
						strokeWidth={ICON_STROKE}
					/>
				</TouchableOpacityBox>
			</Box>
			<KeyboardScreen
				contentContainerStyle={{
					paddingBottom: isKeyboardVisible
						? theme.spacing.s16
						: Math.max(insets.bottom, theme.spacing.s24),
				}}
				testID="signin-keyboard-screen"
			>
				<Box
					flex={isKeyboardVisible ? undefined : 1}
					justifyContent={isKeyboardVisible ? "flex-start" : "center"}
					paddingHorizontal="s24"
					paddingTop="s16"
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
						onForgotPassword={() =>
							navigation.navigate("forgotPassword", {
								email: email.trim() || undefined,
							})
						}
						password={password}
					/>
				</Box>

				<LoginFooter
					canSubmit={canSubmit}
					isBiometricEnabled={isBiometricEnabled}
					isKeyboardVisible={isKeyboardVisible}
					isSubmitting={isSubmitting}
					onBiometricLogin={() => {
						void performBiometricLogin();
					}}
					onCreateAccount={() => navigation.navigate("createAccount")}
					onSubmit={submit}
				/>
			</KeyboardScreen>
		</ScreenBackground>
	);
}
