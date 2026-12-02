import { memo, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, type TextInput } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
	useAnimatedStyle,
	useSharedValue,
	withSequence,
	withTiming,
} from "react-native-reanimated";

import { Box, InputBox, TouchableOpacityBox } from "@components/Box";
import { Icon, type IconName } from "@components/Icon";
import { fontSizeMapper, getFontFamily, Text } from "@components/Text";
import type { TransactionSuggestion } from "@domain/chat";
import type { PendingChatAudio } from "@hooks/useChat";
import { theme } from "@theme/theme";

import { ChatAudioBubble } from "../ChatAudioBubble";

const ACTION_SIZE = theme.spacing.s40;
const ICON_SIZE = theme.spacing.s20;
const ICON_STROKE_WIDTH = 2;
const PENDING_AUDIO_MESSAGE_ID = "composer-pending-audio";
const INPUT_PRESET = fontSizeMapper["body_14/20"];
const INPUT_FONT_FAMILY = getFontFamily("medium");
const QUICK_EXPENSE_AMOUNT_PLACEHOLDER = "__";
const HOLD_SCALE = 1.18;

function buildQuickExpenseDraft(title: string): {
	text: string;
	selection: { start: number; end: number };
} {
	const trimmed = title.trim();
	const prefix = `${trimmed} por `;
	const text = `${prefix}${QUICK_EXPENSE_AMOUNT_PLACEHOLDER} reais`;
	const start = prefix.length;
	return {
		text,
		selection: {
			start,
			end: start + QUICK_EXPENSE_AMOUNT_PLACEHOLDER.length,
		},
	};
}

type ChatComposerProps = {
	value: string;
	suggestions?: TransactionSuggestion[];
	pendingAudio?: PendingChatAudio | null;
	onChangeText: (text: string) => void;
	onSelectSuggestion: (title: string) => void;
	onSend: () => void;
	onStartRecording: () => void;
	onStopRecording: () => void;
	onDiscardPendingAudio: () => void;
	onSendPendingAudio: () => void;
	isRecording?: boolean;
	isSubmitting?: boolean;
};

export const ChatComposer = memo(function ChatComposer({
	value,
	suggestions = [],
	pendingAudio = null,
	onChangeText,
	onSelectSuggestion,
	onSend,
	onStartRecording,
	onStopRecording,
	onDiscardPendingAudio,
	onSendPendingAudio,
	isRecording = false,
	isSubmitting = false,
}: ChatComposerProps) {
	const inputRef = useRef<TextInput>(null);
	const holdActiveRef = useRef(false);
	const [selection, setSelection] = useState<
		{ start: number; end: number } | undefined
	>(undefined);
	const micScale = useSharedValue(1);
	const trashScale = useSharedValue(1);
	const trashOpacity = useSharedValue(1);

	const hasText = value.trim().length > 0;
	const actionDisabled = isSubmitting;
	const showPendingAudio = Boolean(pendingAudio);
	const isProcessingAudio = showPendingAudio && isSubmitting;
	const isMicMode = !showPendingAudio && !hasText;

	const handleSelectSuggestion = (title: string) => {
		const { text, selection: nextSelection } = buildQuickExpenseDraft(title);
		onSelectSuggestion(text);
		setSelection(nextSelection);
		requestAnimationFrame(() => {
			inputRef.current?.focus();
			setSelection(nextSelection);
			setTimeout(() => setSelection(undefined), 80);
		});
	};

	const handleChangeText = (text: string) => {
		setSelection(undefined);
		onChangeText(text);
	};

	const actionIcon: IconName = showPendingAudio
		? "Send"
		: hasText
			? "Send"
			: isRecording
				? "Square"
				: "Mic";
	const actionLabel = showPendingAudio
		? "Enviar áudio"
		: hasText
			? "Enviar"
			: isRecording
				? "Solte para finalizar"
				: "Segure para gravar";

	const micAnimatedStyle = useAnimatedStyle(() => ({
		transform: [{ scale: micScale.value }],
	}));

	const trashAnimatedStyle = useAnimatedStyle(() => ({
		opacity: trashOpacity.value,
		transform: [{ scale: trashScale.value }],
	}));

	useEffect(() => {
		if (!isRecording) {
			holdActiveRef.current = false;
			micScale.value = withTiming(1, { duration: 120 });
		}
	}, [isRecording, micScale]);

	const handleMicPressIn = () => {
		if (actionDisabled || !isMicMode || holdActiveRef.current) {
			return;
		}

		holdActiveRef.current = true;
		micScale.value = withTiming(HOLD_SCALE, { duration: 120 });
		onStartRecording();
	};

	const handleMicPressOut = () => {
		if (!holdActiveRef.current && !isRecording) {
			micScale.value = withTiming(1, { duration: 120 });
			return;
		}

		holdActiveRef.current = false;
		micScale.value = withTiming(1, { duration: 120 });
		onStopRecording();
	};

	const handleMicPressInRef = useRef(handleMicPressIn);
	handleMicPressInRef.current = handleMicPressIn;
	const handleMicPressOutRef = useRef(handleMicPressOut);
	handleMicPressOutRef.current = handleMicPressOut;

	const micGesture = useMemo(
		() =>
			Gesture.Pan()
				.enabled(isMicMode && !actionDisabled)
				.minDistance(0)
				.hitSlop(12)
				.shouldCancelWhenOutside(false)
				.runOnJS(true)
				.onBegin(() => {
					handleMicPressInRef.current();
				})
				.onFinalize(() => {
					handleMicPressOutRef.current();
				}),
		[actionDisabled, isMicMode],
	);

	const handleActionPress = () => {
		if (actionDisabled || isMicMode) {
			return;
		}

		if (showPendingAudio) {
			onSendPendingAudio();
			return;
		}

		if (hasText) {
			onSend();
		}
	};

	const handleDiscard = () => {
		trashScale.value = withSequence(
			withTiming(0.75, { duration: 90 }),
			withTiming(1.12, { duration: 110 }),
			withTiming(1, { duration: 90 }),
		);
		trashOpacity.value = withSequence(
			withTiming(0.45, { duration: 90 }),
			withTiming(1, { duration: 160 }),
		);
		onDiscardPendingAudio();
	};

	return (
		<Box paddingTop="s8">
			{suggestions.length > 0 && !showPendingAudio ? (
				<ScrollView
					horizontal
					keyboardShouldPersistTaps="always"
					nestedScrollEnabled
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
							onPress={() => handleSelectSuggestion(suggestion.title)}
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
					{isProcessingAudio ? (
						<Box
							accessibilityLabel="Processando áudio"
							accessibilityRole="progressbar"
							alignItems="center"
							flex={1}
							flexDirection="row"
							gap="s10"
							justifyContent="center"
							minHeight={ACTION_SIZE}
							paddingHorizontal="s8"
						>
							<ActivityIndicator color={theme.colors.white} size="small" />
							<Text color="whiteMuted" fontWeight="medium" preset="body_14/20">
								Processando áudio...
							</Text>
						</Box>
					) : (
						<>
							{showPendingAudio && pendingAudio ? (
								<Box
									alignItems="center"
									flex={1}
									flexDirection="row"
									gap="s8"
									style={{ minWidth: 0 }}
								>
									<ChatAudioBubble
										audioUri={pendingAudio.uri}
										compact
										durationLabel={pendingAudio.durationLabel}
										durationMillis={pendingAudio.durationMillis}
										messageId={PENDING_AUDIO_MESSAGE_ID}
									/>
									<Animated.View style={trashAnimatedStyle}>
										<TouchableOpacityBox
											accessibilityLabel="Descartar áudio"
											accessibilityRole="button"
											alignItems="center"
											backgroundColor="midnight"
											borderRadius="s50"
											disabled={actionDisabled}
											height={ACTION_SIZE}
											justifyContent="center"
											onPress={handleDiscard}
											style={{ opacity: actionDisabled ? 0.5 : 1 }}
											width={ACTION_SIZE}
										>
											<Icon
												color="white"
												icon="Trash"
												size={ICON_SIZE}
												strokeWidth={ICON_STROKE_WIDTH}
											/>
										</TouchableOpacityBox>
									</Animated.View>
								</Box>
							) : (
								<Box flex={1} justifyContent="center" minHeight={ACTION_SIZE}>
									<InputBox
										ref={inputRef}
										color="white"
										editable={!isRecording && !isSubmitting}
										fontFamily={INPUT_FONT_FAMILY}
										fontSize={INPUT_PRESET.fontSize}
										onChangeText={handleChangeText}
										onSubmitEditing={hasText ? onSend : undefined}
										placeholder={
											isRecording ? "Gravando áudio..." : "Digite sua mensagem..."
										}
										placeholderTextColor={theme.colors.neutral__06}
										returnKeyType="send"
										selection={selection}
										selectionColor={theme.colors.primary}
										value={value}
									/>
								</Box>
							)}

							{isMicMode ? (
								<GestureDetector gesture={micGesture}>
									<Animated.View style={micAnimatedStyle}>
										<Box
											accessibilityLabel={actionLabel}
											accessibilityRole="button"
											alignItems="center"
											backgroundColor={isRecording ? "primary" : "midnight"}
											borderRadius="s50"
											height={ACTION_SIZE}
											justifyContent="center"
											style={{ opacity: actionDisabled ? 0.5 : 1 }}
											width={ACTION_SIZE}
										>
											<Icon
												color="white"
												icon={actionIcon}
												size={ICON_SIZE}
												strokeWidth={ICON_STROKE_WIDTH}
											/>
										</Box>
									</Animated.View>
								</GestureDetector>
							) : (
								<TouchableOpacityBox
									accessibilityLabel={actionLabel}
									accessibilityRole="button"
									activeOpacity={0.85}
									alignItems="center"
									backgroundColor="midnight"
									borderRadius="s50"
									disabled={actionDisabled}
									height={ACTION_SIZE}
									hitSlop={12}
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
							)}
						</>
					)}
				</Box>
			</Box>
		</Box>
	);
});
