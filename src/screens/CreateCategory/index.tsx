import { useNavigation } from "@react-navigation/native";

import { Box } from "@components/Box";
import { Button } from "@components/Button";
import { FormField } from "@components/FormField";
import { Header } from "@components/Header";
import { KeyboardScreen } from "@components/KeyboardScreen";
import { ProcessStatus } from "@components/ProcessStatus";
import { ScreenBackground } from "@components/ScreenBackground";
import { Text } from "@components/Text";
import { useCreateCategory } from "@hooks/useCreateCategory";
import type { TAppStackNavigationProp } from "@routes/types";
import {
	CREATE_CATEGORY_PROCESSING_DURATION_MS,
	CREATE_CATEGORY_PROCESSING_MESSAGE_INTERVAL_MS,
	CREATE_CATEGORY_PROCESSING_MESSAGES,
} from "@utils/processingMessages";

export function CreateCategory() {
	const navigation = useNavigation<TAppStackNavigationProp>();
	const {
		name,
		setName,
		isSubmitting,
		errorMessage,
		canSubmit,
		startSubmit,
		submitCreate,
	} = useCreateCategory({
		onSuccess: () => navigation.goBack(),
	});

	if (isSubmitting) {
		return (
			<ScreenBackground variant="light">
				<ProcessStatus
					messageIntervalMs={CREATE_CATEGORY_PROCESSING_MESSAGE_INTERVAL_MS}
					messages={CREATE_CATEGORY_PROCESSING_MESSAGES}
					minDurationMs={CREATE_CATEGORY_PROCESSING_DURATION_MS}
					onReady={submitCreate}
					title="Salvando categoria"
					variant="light"
				/>
			</ScreenBackground>
		);
	}

	return (
		<ScreenBackground variant="light">
			<Header variant="goBack" onGoBack={() => navigation.goBack()} />

			<KeyboardScreen
				testID="create-category-keyboard-screen"
				footer={
					<Box paddingHorizontal="s24" paddingTop="s16">
						<Button
							disabled={!canSubmit}
							onPress={startSubmit}
							title="Salvar categoria"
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
							onSubmitEditing={startSubmit}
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
