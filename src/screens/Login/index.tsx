import { LockKeyhole, Mail } from "lucide-react-native";

import { Box } from "@components/Box";
import { BrandLogo } from "@components/BrandLogo";
import { Button } from "@components/Button";
import { FormField } from "@components/FormField";
import { GlassSurface } from "@components/GlassSurface";
import { KeyboardCollapsible } from "@components/KeyboardCollapsible";
import { KeyboardScreen } from "@components/KeyboardScreen";
import { ScreenBackground } from "@components/ScreenBackground";
import { Text } from "@components/Text";

const INTRO_MAX_WIDTH = 370;
const CARD_SHADOW_OFFSET = { width: 0, height: 12 };
const CARD_SHADOW_OPACITY = 0.14;
const CARD_SHADOW_RADIUS = 24;

export function LoginScreen() {
	return (
		<ScreenBackground>
			<KeyboardScreen
				testID="signin-keyboard-screen"
				footer={
					<Box gap="s12" paddingHorizontal="s24" paddingTop="s16">
						<Button title="Entrar" />
						<Button title="Criar conta" variant="createAccount" />
					</Box>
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
										Balance Tracking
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

					<GlassSurface
						borderRadius="s24"
						gap="s14"
						padding="s20"
						shadowColor="black"
						shadowOffset={CARD_SHADOW_OFFSET}
						shadowOpacity={CARD_SHADOW_OPACITY}
						shadowRadius={CARD_SHADOW_RADIUS}
					>
						<FormField
							label="Email"
							autoCapitalize="none"
							autoComplete="email"
							icon={Mail}
							keyboardType="email-address"
							placeholder="Digite seu email"
							textContentType="emailAddress"
						/>
						<FormField
							label="Senha"
							autoCapitalize="none"
							autoComplete="current-password"
							icon={LockKeyhole}
							placeholder="********"
							secureTextEntry
							textContentType="password"
						/>
					</GlassSurface>
				</Box>
			</KeyboardScreen>
		</ScreenBackground>
	);
}
