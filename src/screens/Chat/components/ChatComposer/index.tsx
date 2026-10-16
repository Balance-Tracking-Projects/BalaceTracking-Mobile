import { ScrollView } from "react-native";

import { Box, InputBox, TouchableOpacityBox } from "@components/Box";
import { Icon, type IconName } from "@components/Icon";
import { fontSizeMapper, getFontFamily, Text } from "@components/Text";
import type { TransactionSuggestion } from "@domain/chat";
import { theme } from "@theme/theme";

const ACTION_SIZE = theme.spacing.s40;
const ICON_SIZE = theme.spacing.s20;
const ICON_STROKE_WIDTH = 2;
const INPUT_PRESET = fontSizeMapper["body_14/20"];
const INPUT_FONT_FAMILY = getFontFamily("medium");

type ChatComposerProps = {
	value: string;
	suggestions?: TransactionSuggestion[];
	onChangeText: (text: string) => void;
	onSelectSuggestion: (title: string) => void;
	onSend: () => void;
	onToggleRecording: () => void;
	isRecording?: boolean;
	isSubmitting?: boolean;
};

export function ChatComposer({
	value,
	suggestions = [],
	onChangeText,
	onSelectSuggestion,
	onSend,
	onToggleRecording,
	isRecording = false,
	isSubmitting = false,
}: ChatComposerProps) {
	const hasText = value.trim().length > 0;
	const actionDisabled = isSubmitting;
	const actionIcon: IconName = hasText ? "Send" : isRecording ? "Square" : "Mic";
	const actionLabel = hasText
		? "Enviar"
		: isRecording
			? "Parar e enviar áudio"
			: "Gravar áudio";

	const handleActionPress = () => {
		if (actionDisabled) {
			return;
		}

		if (hasText) {
			onSend();
			return;
		}

		onToggleRecording();
	};

	return (
		<Box paddingTop="s8">
			{suggestions.length > 0 ? (
				<ScrollView
					horizontal
					keyboardShouldPersistTaps="handled"
					showsHorizontalScrollIndicator={false}
					contentContainerStyle={{
						gap: theme.spacing.s8,
						paddingHorizontal: theme.spacing.s16,
						paddingBottom: theme.spacing.s8,
					}}
				>
					{suggestions.map((suggestion) => (
						<TouchableOpacityBox
							accessibilityRole="button"
							backgroundColor="navy"
							borderRadius="s50"
							key={suggestion.id ?? suggestion.title}
							onPress={() => onSelectSuggestion(suggestion.title)}
							paddingHorizontal="s14"
							paddingVertical="s8"
						>
							<Text color="white" fontWeight="medium" preset="body_12/14">
								{suggestion.title}
							</Text>
						</TouchableOpacityBox>
					))}
				</ScrollView>
			) : null}
			<Box paddingHorizontal="s16">
			<Box
				alignItems="center"
				backgroundColor="navy"
				borderRadius="s50"
				flexDirection="row"
				gap="s10"
				minHeight={ACTION_SIZE + theme.spacing.s16}
				paddingHorizontal="s10"
				paddingVertical="s8"
			>
				<TouchableOpacityBox
					accessibilityLabel="Anexar"
					accessibilityRole="button"
					alignItems="center"
					backgroundColor="midnight"
					borderRadius="s50"
					height={ACTION_SIZE}
					justifyContent="center"
					width={ACTION_SIZE}
				>
					<Icon
						color="white"
						icon="Plus"
						size={ICON_SIZE}
						strokeWidth={ICON_STROKE_WIDTH}
					/>
				</TouchableOpacityBox>

				<Box flex={1} justifyContent="center" minHeight={ACTION_SIZE}>
					<InputBox
						color="white"
						editable={!isRecording && !isSubmitting}
						fontFamily={INPUT_FONT_FAMILY}
						fontSize={INPUT_PRESET.fontSize}
						onChangeText={onChangeText}
						onSubmitEditing={hasText ? onSend : undefined}
						placeholder={
							isRecording ? "Gravando áudio..." : "Digite sua mensagem..."
						}
						placeholderTextColor={theme.colors.neutral__06}
						returnKeyType="send"
						selectionColor={theme.colors.primary}
						value={value}
					/>
				</Box>

				<TouchableOpacityBox
					accessibilityLabel={actionLabel}
					accessibilityRole="button"
					activeOpacity={0.85}
					alignItems="center"
					backgroundColor={isRecording ? "primary" : "midnight"}
					borderRadius="s50"
					disabled={actionDisabled}
					height={ACTION_SIZE}
					justifyContent="center"
					onPress={handleActionPress}
					style={{ opacity: actionDisabled ? 0.5 : 1 }}
					width={ACTION_SIZE}
				>
					<Icon
						color="white"
						icon={actionIcon}
						size={ICON_SIZE}
						strokeWidth={ICON_STROKE_WIDTH}
					/>
				</TouchableOpacityBox>
			</Box>
			</Box>
		</Box>
	);
}
