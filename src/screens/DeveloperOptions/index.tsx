import { useNavigation } from "@react-navigation/native";
import { ActivityIndicator } from "react-native";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Button } from "@components/Button";
import { FormField } from "@components/FormField";
import { Header } from "@components/Header";
import { KeyboardScreen } from "@components/KeyboardScreen";
import { ScreenBackground } from "@components/ScreenBackground";
import { Text } from "@components/Text";
import { useDeveloperOptions } from "@hooks/useDeveloperOptions";
import type { TAppStackNavigationProp } from "@routes/types";
import { theme } from "@theme/theme";

export function DeveloperOptions() {
	const navigation = useNavigation<TAppStackNavigationProp>();
	const {
		mode,
		setMode,
		customUrl,
		setCustomUrl,
		defaultUrl,
		effectiveUrl,
		isLoading,
		isSaving,
		errorMessage,
		successMessage,
		save,
	} = useDeveloperOptions();

	return (
		<ScreenBackground variant="light">
			<Header
				disabled={isSaving}
				onGoBack={() => navigation.goBack()}
				variant="goBack"
			/>
			<KeyboardScreen
				testID="developer-options-keyboard-screen"
				footer={
					<Box paddingHorizontal="s24" paddingTop="s16">
						<Button
							disabled={isSaving || isLoading}
							onPress={() => {
								void save();
							}}
							title={isSaving ? "Salvando..." : "Salvar"}
						/>
					</Box>
				}
			>
				<Box paddingHorizontal="s24" paddingTop="s16">
					<Text color="textPrimary" fontWeight="bold" preset="headline_24/32">
						Opções de desenvolvedor
					</Text>
					<Text
						color="textSecondary"
						fontWeight="regular"
						marginTop="s8"
						preset="body_14/20"
					>
						Defina a URL da API (padrão do app ou personalizada).
					</Text>

					{isLoading ? (
						<Box alignItems="center" marginTop="s40">
							<ActivityIndicator color={theme.colors.primary} />
						</Box>
					) : (
						<Box gap="s16" marginTop="s28">
							<Text
								color="textSecondary"
								fontWeight="semibold"
								preset="body_12/14"
							>
								FONTE DA URL
							</Text>
							<Box flexDirection="row" gap="s8">
								{(
									[
										{ id: "default" as const, label: "Padrão" },
										{ id: "custom" as const, label: "Personalizada" },
									] as const
								).map((option) => {
									const selected = mode === option.id;
									return (
										<TouchableOpacityBox
											key={option.id}
											accessibilityRole="button"
											backgroundColor={selected ? "primary" : "surface"}
											borderRadius="s50"
											flex={1}
											onPress={() => setMode(option.id)}
											paddingVertical="s12"
											style={
												selected
													? undefined
													: {
															borderColor: theme.colors.border,
															borderWidth: 1,
															alignItems: "center",
														}
											}
											alignItems="center"
										>
											<Text
												color={selected ? "white" : "textPrimary"}
												fontWeight="semibold"
												preset="body_14/20"
											>
												{option.label}
											</Text>
										</TouchableOpacityBox>
									);
								})}
							</Box>

							{mode === "custom" ? (
								<FormField
									autoCapitalize="none"
									autoCorrect={false}
									label="URL DA API"
									onChangeText={setCustomUrl}
									placeholder="https://seu-host.ngrok-free.app"
									value={customUrl}
								/>
							) : (
								<Box
									backgroundColor="surfaceMuted"
									borderRadius="s16"
									padding="s14"
								>
									<Text
										color="textSecondary"
										fontWeight="regular"
										preset="body_12/14"
									>
										Padrão
									</Text>
									<Text
										color="textPrimary"
										fontWeight="medium"
										marginTop="s4"
										preset="body_12/14"
									>
										{defaultUrl}
									</Text>
								</Box>
							)}

							<Box
								backgroundColor="surface"
								borderRadius="s16"
								padding="s14"
								style={{
									borderColor: theme.colors.border,
									borderWidth: 1,
								}}
							>
								<Text
									color="textSecondary"
									fontWeight="regular"
									preset="body_12/14"
								>
									URL efetiva
								</Text>
								<Text
									color="textPrimary"
									fontWeight="medium"
									marginTop="s4"
									preset="body_12/14"
								>
									{effectiveUrl}
								</Text>
							</Box>

							{errorMessage ? (
								<Text color="error" fontWeight="medium" preset="body_12/14">
									{errorMessage}
								</Text>
							) : null}
							{successMessage ? (
								<Text color="success" fontWeight="medium" preset="body_12/14">
									{successMessage}
								</Text>
							) : null}
						</Box>
					)}
				</Box>
			</KeyboardScreen>
		</ScreenBackground>
	);
}
