import { useNavigation } from "@react-navigation/native";

import { Box } from "@components/Box";
import { Button } from "@components/Button";
import { FormField } from "@components/FormField";
import { Header } from "@components/Header";
import { KeyboardScreen } from "@components/KeyboardScreen";
import { ScreenBackground } from "@components/ScreenBackground";
import { Text } from "@components/Text";
import { useCreateCategory } from "@hooks/useCreateCategory";
import type { TAppStackNavigationProp } from "@routes/types";

export function CreateCategory() {
	const navigation = useNavigation<TAppStackNavigationProp>();
	const {
		name,
		setName,
		isSubmitting,
		errorMessage,
		canSubmit,
		submit,
	} = useCreateCategory({
		onSuccess: () => navigation.goBack(),
	});

	return (
		<ScreenBackground variant="light">
			<Header
				disabled={isSubmitting}
				onGoBack={() => navigation.goBack()}
				variant="goBack"
			/>

			<KeyboardScreen
				testID="create-category-keyboard-screen"
				footer={
					<Box paddingHorizontal="s24" paddingTop="s16">
						<Button
							disabled={!canSubmit}
							onPress={() => {
								void submit();
							}}
							title={isSubmitting ? "Salvando..." : "Salvar categoria"}
						/>
					</Box>
				}
			>
				<Box paddingHorizontal="s24" paddingTop="s32">
					<Text color="textPrimary" fontWeight="bold" preset="headline_24/32">
						Nova categoria
					</Text>
					<Text
						color="textSecondary"
						fontWeight="regular"
						marginTop="s8"
						preset="body_14/20"
					>
						Escolha um nome para organizar melhor seus lançamentos.
					</Text>

					<Box marginTop="s32">
						<FormField
							autoCapitalize="sentences"
							autoCorrect={false}
							autoFocus
							icon="Plus"
							label="Nome"
							labelColor="textSecondary"
							onChangeText={setName}
							onSubmitEditing={() => {
								void submit();
							}}
							placeholder="Ex.: Academia, Petshop..."
							returnKeyType="done"
							value={name}
						/>
					</Box>

					{errorMessage ? (
						<Text
							color="error"
							fontWeight="medium"
							marginTop="s12"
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
