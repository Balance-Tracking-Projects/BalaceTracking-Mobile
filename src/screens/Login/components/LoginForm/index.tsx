import { TouchableOpacityBox } from "@components/Box";
import { FormField } from "@components/FormField";
import { GlassSurface } from "@components/GlassSurface";
import { Text } from "@components/Text";
import { theme } from "@theme/theme";

const CARD_SHADOW_OFFSET = { width: 0, height: 12 };
const CARD_SHADOW_OPACITY = 0.14;
const CARD_SHADOW_RADIUS = 24;

type LoginFormProps = {
	email: string;
	password: string;
	errorMessage?: string;
	onChangeEmail: (email: string) => void;
	onChangePassword: (password: string) => void;
	onForgotPassword: () => void;
};

export function LoginForm({
	email,
	password,
	errorMessage,
	onChangeEmail,
	onChangePassword,
	onForgotPassword,
}: LoginFormProps) {
	return (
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
				autoCorrect={false}
				icon="Mail"
				keyboardType="email-address"
				onChangeText={onChangeEmail}
				placeholder="Digite seu email"
				textContentType="emailAddress"
				transparentBackground
				value={email}
			/>
			<FormField
				label="Senha"
				autoCapitalize="none"
				autoComplete="current-password"
				icon="LockKeyhole"
				onChangeText={onChangePassword}
				placeholder="********"
				secureTextEntry
				showPasswordToggle
				textContentType="password"
				transparentBackground
				value={password}
			/>
			<TouchableOpacityBox
				accessibilityLabel="Esqueci minha senha"
				accessibilityRole="button"
				alignSelf="flex-end"
				hitSlop={theme.spacing.s8}
				onPress={onForgotPassword}
			>
				<Text color="primary" fontWeight="semibold" preset="body_12/16">
					Esqueci minha senha
				</Text>
			</TouchableOpacityBox>
			{errorMessage ? (
				<Text color="error" fontWeight="medium" preset="body_12/16">
					{errorMessage}
				</Text>
			) : null}
		</GlassSurface>
	);
}
