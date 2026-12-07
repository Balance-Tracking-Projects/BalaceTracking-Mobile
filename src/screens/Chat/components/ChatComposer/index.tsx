import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, type TextInput } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
	cancelAnimation,
	Easing,
	useAnimatedStyle,
	useSharedValue,
	withRepeat,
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
const RECORDING_SCALE = 1.4;
const TAP_MAX_DURATION_MS = 1_300;
const SLIDE_CANCEL_THRESHOLD = 90;
const SLIDE_CANCEL_MAX_DRAG = 110;
const DEFAULT_MAX_RECORDING_DURATION_MS = 10_000;
const NEAR_LIMIT_MS = 8_000;
const RECORDING_DISPLAY_TICK_MS = 250;

function formatRecordingTime(durationMillis: number): string {
	const totalSeconds = Math.max(0, Math.floor(durationMillis / 1000));
	const minutes = Math.floor(totalSeconds / 60);
	const seconds = (totalSeconds % 60).toString().padStart(2, "0");
	return `${minutes}:${seconds}`;
}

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

export type ExternalDraftRequest = {
	id: number;
	text: string;
};

type ChatComposerProps = {
	suggestions?: TransactionSuggestion[];
	pendingAudio?: PendingChatAudio | null;
	externalDraft?: ExternalDraftRequest | null;
	onSend: (text: string) => void;
	onStartRecording: () => void;
	onStopRecording: () => void;
	onCancelRecording: () => void;
	onStopAndSendRecording: () => void;
	onDiscardPendingAudio: () => void;
	onSendPendingAudio: () => void;
	isRecording?: boolean;
	maxRecordingDurationMs?: number;
	maxDurationReached?: boolean;
	isSubmitting?: boolean;
	isSubmittingAudio?: boolean;
	focusTrigger?: number;
};

export const ChatComposer = memo(function ChatComposer({
	suggestions = [],
	pendingAudio = null,
	externalDraft = null,
	onSend,
	onStartRecording,
	onStopRecording,
	onCancelRecording,
	onStopAndSendRecording,
	onDiscardPendingAudio,
	onSendPendingAudio,
	isRecording = false,
	maxRecordingDurationMs = DEFAULT_MAX_RECORDING_DURATION_MS,
	maxDurationReached = false,
	isSubmitting = false,
	isSubmittingAudio = false,
	focusTrigger = 0,
}: ChatComposerProps) {
	const [draft, setDraft] = useState("");
	const [recordingDurationMs, setRecordingDurationMs] = useState(0);
	const inputRef = useRef<TextInput>(null);
	const holdActiveRef = useRef(false);
	const pressStartTimeRef = useRef(0);
	const lastTranslationXRef = useRef(0);
	const cancelledBySlideRef = useRef(false);
	const [isLockedRecording, setIsLockedRecording] = useState(false);
	const [selection, setSelection] = useState<
		{ start: number; end: number } | undefined
	>(undefined);
	const micScale = useSharedValue(1);
	const micTranslateX = useSharedValue(0);
	const slideProgress = useSharedValue(0);
	const recordingDotOpacity = useSharedValue(1);
	const recordingProgress = useSharedValue(0);
	const trashScale = useSharedValue(1);
	const trashOpacity = useSharedValue(1);

	const hasText = draft.trim().length > 0;
	const actionDisabled = isSubmitting;
	const showPendingAudio = Boolean(pendingAudio);
	const isProcessingAudio = isSubmittingAudio;
	const isMicMode = !showPendingAudio && !hasText;

	useEffect(() => {
		if (!externalDraft) {
			return;
		}
		setSelection(undefined);
		setDraft(externalDraft.text);
	}, [externalDraft]);

	useEffect(() => {
		if (!focusTrigger) {
			return;
		}
		requestAnimationFrame(() => {
			inputRef.current?.focus();
		});
	}, [focusTrigger]);

	const handleSelectSuggestion = useCallback((title: string) => {
		const { text, selection: nextSelection } = buildQuickExpenseDraft(title);
		setDraft(text);
		setSelection(nextSelection);
		requestAnimationFrame(() => {
			inputRef.current?.focus();
			setSelection(nextSelection);
			setTimeout(() => setSelection(undefined), 80);
		});
	}, []);

	const handleChangeText = useCallback((text: string) => {
		setSelection(undefined);
		setDraft(text);
	}, []);

	const handleSendText = useCallback(() => {
		const trimmed = draft.trim();
		if (!trimmed || actionDisabled) {
			return;
		}
		setSelection(undefined);
		setDraft("");
		onSend(trimmed);
	}, [actionDisabled, draft, onSend]);

	const actionIcon: IconName = showPendingAudio
		? "Send"
		: hasText
			? "Send"
			: isLockedRecording
				? "Send"
				: "Mic";
	const actionLabel = showPendingAudio
		? "Enviar áudio"
		: hasText
			? "Enviar"
			: isLockedRecording
				? "Enviar áudio"
				: isRecording
					? "Solte para finalizar"
					: "Toque ou segure para gravar";

	const micAnimatedStyle = useAnimatedStyle(() => ({
		transform: [
			{ translateX: micTranslateX.value },
			{ scale: micScale.value },
		],
	}));

	const slideDefaultAnimatedStyle = useAnimatedStyle(() => ({
		opacity: 1 - slideProgress.value,
		transform: [{ translateX: -slideProgress.value * 14 }],
	}));

	const slideCancelAnimatedStyle = useAnimatedStyle(() => ({
		opacity: slideProgress.value,
		transform: [{ translateX: (1 - slideProgress.value) * 8 }],
	}));

	const recordingDotAnimatedStyle = useAnimatedStyle(() => ({
		opacity: recordingDotOpacity.value,
	}));

	const recordingBarStyle = useAnimatedStyle(() => ({
		width: `${recordingProgress.value * 100}%`,
	}));

	const trashAnimatedStyle = useAnimatedStyle(() => ({
		opacity: trashOpacity.value,
		transform: [{ scale: trashScale.value }],
	}));

	useEffect(() => {
		if (!isRecording) {
			holdActiveRef.current = false;
			setIsLockedRecording(false);
			setRecordingDurationMs(0);
			micScale.value = withTiming(1, { duration: 140 });
			micTranslateX.value = withTiming(0, { duration: 140 });
			slideProgress.value = withTiming(0, { duration: 140 });
			cancelAnimation(recordingDotOpacity);
			cancelAnimation(recordingProgress);
			recordingDotOpacity.value = 1;
			recordingProgress.value = 0;
			return;
		}

		const startedAt = Date.now();
		setRecordingDurationMs(0);
		micScale.value = withTiming(RECORDING_SCALE, { duration: 140 });
		recordingDotOpacity.value = withRepeat(
			withSequence(
				withTiming(0.3, { duration: 550 }),
				withTiming(1, { duration: 550 }),
			),
			-1,
			false,
		);
		recordingProgress.value = 0;
		recordingProgress.value = withTiming(1, {
			duration: maxRecordingDurationMs,
			easing: Easing.linear,
		});

		const intervalId = setInterval(() => {
			const elapsed = Math.min(maxRecordingDurationMs, Date.now() - startedAt);
			setRecordingDurationMs(elapsed);
		}, RECORDING_DISPLAY_TICK_MS);

		return () => {
			clearInterval(intervalId);
			cancelAnimation(recordingDotOpacity);
			cancelAnimation(recordingProgress);
		};
	}, [
		isRecording,
		maxRecordingDurationMs,
		micScale,
		micTranslateX,
		recordingDotOpacity,
		recordingProgress,
		slideProgress,
	]);

	const handleMicPressIn = () => {
		if (
			actionDisabled ||
			!isMicMode ||
			isLockedRecording ||
			holdActiveRef.current
		) {
			return;
		}

		holdActiveRef.current = true;
		pressStartTimeRef.current = Date.now();
		lastTranslationXRef.current = 0;
		cancelledBySlideRef.current = false;
		micScale.value = withTiming(RECORDING_SCALE, { duration: 140 });
		onStartRecording();
	};

	const handleMicDragUpdate = (translationX: number) => {
		if (!holdActiveRef.current || cancelledBySlideRef.current) {
			return;
		}

		lastTranslationXRef.current = translationX;
		const clampedX = Math.min(0, Math.max(-SLIDE_CANCEL_MAX_DRAG, translationX));
		micTranslateX.value = clampedX;
		slideProgress.value = Math.min(
			1,
			Math.max(0, -clampedX / SLIDE_CANCEL_THRESHOLD),
		);

		if (translationX <= -SLIDE_CANCEL_THRESHOLD) {
			cancelledBySlideRef.current = true;
			holdActiveRef.current = false;
			micTranslateX.value = withTiming(0, { duration: 140 });
			micScale.value = withTiming(1, { duration: 140 });
			slideProgress.value = withTiming(0, { duration: 140 });
			onCancelRecording();
		}
	};

	const handleMicPressOut = () => {
		micTranslateX.value = withTiming(0, { duration: 140 });
		slideProgress.value = withTiming(0, { duration: 140 });

		if (cancelledBySlideRef.current) {
			cancelledBySlideRef.current = false;
			return;
		}

		if (!holdActiveRef.current) {
			return;
		}

		holdActiveRef.current = false;
		const elapsed = Date.now() - pressStartTimeRef.current;
		const movedLeft = lastTranslationXRef.current <= -30;

		if (elapsed < TAP_MAX_DURATION_MS && !movedLeft) {
			setIsLockedRecording(true);
			return;
		}

		micScale.value = withTiming(1, { duration: 140 });
		onStopRecording();
	};

	const handleMicPressInRef = useRef(handleMicPressIn);
	handleMicPressInRef.current = handleMicPressIn;
	const handleMicDragUpdateRef = useRef(handleMicDragUpdate);
	handleMicDragUpdateRef.current = handleMicDragUpdate;
	const handleMicPressOutRef = useRef(handleMicPressOut);
	handleMicPressOutRef.current = handleMicPressOut;

	const micGesture = useMemo(
		() =>
			Gesture.Pan()
				.enabled(isMicMode && !isLockedRecording && !actionDisabled)
				.minDistance(0)
				.hitSlop(12)
				.shouldCancelWhenOutside(false)
				.runOnJS(true)
				.onBegin(() => {
					handleMicPressInRef.current();
				})
				.onUpdate((event) => {
					handleMicDragUpdateRef.current(event.translationX);
				})
				.onFinalize(() => {
					handleMicPressOutRef.current();
				}),
		[actionDisabled, isLockedRecording, isMicMode],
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
			handleSendText();
		}
	};

	const handleStopAndSend = () => {
		if (actionDisabled) {
			return;
		}

		setIsLockedRecording(false);
		micScale.value = withTiming(1, { duration: 140 });
		onStopAndSendRecording();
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

	const isNearLimit = recordingDurationMs >= NEAR_LIMIT_MS;
	const currentRecordingLabel = formatRecordingTime(recordingDurationMs);
	const maxRecordingLabel = formatRecordingTime(maxRecordingDurationMs);
	const showSuggestions =
		suggestions.length > 0 &&
		!showPendingAudio &&
		!isRecording &&
		!isSubmittingAudio;
	const showMaxDurationBadge =
		maxDurationReached && showPendingAudio && !isSubmittingAudio;

	return (
		<Box paddingTop="s8" style={{ overflow: "visible" }}>
			{showSuggestions ? (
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

			{showMaxDurationBadge ? (
				<Box alignItems="center" marginBottom="s8" paddingHorizontal="s16">
					<Box
						alignItems="center"
						backgroundColor="navy"
						borderRadius="s50"
						flexDirection="row"
						gap="s6"
						paddingHorizontal="s12"
						paddingVertical="s6"
						style={{
							borderColor: "rgba(255, 255, 255, 0.14)",
							borderWidth: 1,
						}}
					>
						<Icon
							color="primaryMuted"
							icon="Clock"
							size={13}
							strokeWidth={ICON_STROKE_WIDTH}
						/>
						<Text color="whiteMuted" fontWeight="medium" preset="body_12/14">
							Duração máxima de 10s atingida
						</Text>
					</Box>
				</Box>
			) : null}

			<Box paddingHorizontal="s16" style={{ overflow: "visible" }}>
				<Box
					alignItems="center"
					backgroundColor="navy"
					borderRadius="s50"
					flexDirection="row"
					gap="s10"
					minHeight={ACTION_SIZE + theme.spacing.s16}
					paddingHorizontal="s10"
					paddingVertical="s8"
					style={{ overflow: "visible" }}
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
							) : isRecording ? (
								<Box
									flex={1}
									gap="s4"
									justifyContent="center"
									minHeight={ACTION_SIZE}
									paddingLeft="s6"
									style={{ minWidth: 0 }}
								>
									<Box
										alignItems="center"
										flexDirection="row"
										gap="s8"
										justifyContent="space-between"
									>
										<Box alignItems="center" flexDirection="row" gap="s8">
											<Animated.View style={recordingDotAnimatedStyle}>
												<Box
													backgroundColor="error"
													borderRadius="s50"
													height={theme.spacing.s8}
													width={theme.spacing.s8}
												/>
											</Animated.View>
											<Text
												color={isNearLimit ? "error" : "white"}
												fontWeight="semibold"
												preset="body_12/14"
												style={{ fontVariant: ["tabular-nums"] }}
											>
												{`${currentRecordingLabel} / ${maxRecordingLabel}`}
											</Text>
										</Box>

										{isLockedRecording ? (
											<TouchableOpacityBox
												accessibilityLabel="Cancelar gravação"
												accessibilityRole="button"
												alignItems="center"
												backgroundColor="midnight"
												borderRadius="s50"
												height={ACTION_SIZE}
												justifyContent="center"
												onPress={onCancelRecording}
												width={ACTION_SIZE}
											>
												<Icon
													color="whiteMuted"
													icon="Trash"
													size={ICON_SIZE}
													strokeWidth={ICON_STROKE_WIDTH}
												/>
											</TouchableOpacityBox>
										) : (
											<Box
												flex={1}
												justifyContent="center"
												minHeight={theme.spacing.s20}
												style={{ alignItems: "flex-end", minWidth: 0 }}
											>
												<Animated.View style={slideDefaultAnimatedStyle}>
													<Box alignItems="center" flexDirection="row" gap="s4">
														<Icon
															color="whiteMuted"
															icon="ChevronLeft"
															size={14}
															strokeWidth={ICON_STROKE_WIDTH}
														/>
														<Text
															color="whiteMuted"
															fontWeight="medium"
															preset="body_12/14"
														>
															Deslize para cancelar
														</Text>
													</Box>
												</Animated.View>
												<Animated.View
													pointerEvents="none"
													style={[
														{
															position: "absolute",
															right: 0,
														},
														slideCancelAnimatedStyle,
													]}
												>
													<Box alignItems="center" flexDirection="row" gap="s4">
														<Icon
															color="error"
															icon="Trash"
															size={14}
															strokeWidth={ICON_STROKE_WIDTH}
														/>
														<Text
															color="error"
															fontWeight="medium"
															preset="body_12/14"
														>
															Solte para excluir
														</Text>
													</Box>
												</Animated.View>
											</Box>
										)}
									</Box>

									<Box
										backgroundColor="whiteSubtle"
										borderRadius="s2"
										height={2}
										overflow="hidden"
									>
										<Animated.View
											style={[
												{
													backgroundColor: isNearLimit
														? theme.colors.error
														: theme.colors.primaryMuted,
													borderRadius: theme.borderRadii.s2,
													height: "100%",
												},
												recordingBarStyle,
											]}
										/>
									</Box>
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
										onSubmitEditing={hasText ? handleSendText : undefined}
										placeholder="Digite sua mensagem..."
										placeholderTextColor={theme.colors.neutral__06}
										returnKeyType="send"
										selection={selection}
										selectionColor={theme.colors.primary}
										value={draft}
									/>
								</Box>
							)}

							{isMicMode ? (
								<Animated.View style={[micAnimatedStyle, { zIndex: 10 }]}>
									{isLockedRecording ? (
										<TouchableOpacityBox
											accessibilityLabel={actionLabel}
											accessibilityRole="button"
											activeOpacity={0.85}
											alignItems="center"
											backgroundColor="primary"
											borderRadius="s50"
											disabled={actionDisabled}
											height={ACTION_SIZE}
											hitSlop={12}
											justifyContent="center"
											onPress={handleStopAndSend}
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
									) : (
										<GestureDetector gesture={micGesture}>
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
										</GestureDetector>
									)}
								</Animated.View>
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
