import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { useFocusEffect } from "@react-navigation/native";
import {
	ActivityIndicator,
	AppState,
	FlatList,
	Keyboard,
	Platform,
	type ListRenderItemInfo,
} from "react-native";
import {
	KeyboardAvoidingView,
	type KeyboardAvoidingViewProps,
	useKeyboardHandler,
	useReanimatedKeyboardAnimation,
} from "react-native-keyboard-controller";
import Animated, {
	FadeInUp,
	FadeOutUp,
	interpolate,
	runOnJS,
	useAnimatedStyle,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
	Box,
	createBoxComponent,
	LinearGradientBox,
	TouchableOpacityBox,
} from "@components/Box";
import { Icon } from "@components/Icon";
import { Text } from "@components/Text";
import type { ChatUiMessage } from "@domain/chat";
import { MAX_RECORDING_DURATION_MS, useChat } from "@hooks/useChat";
import { tabPageStore } from "@store/tabPageStore";
import { theme } from "@theme/theme";
import {
	type DetectedPix,
	markPixClipboardHandled,
	readNewPixFromClipboard,
} from "@utils/pixClipboardParser";

import {
	ChatAudioPlaybackProvider,
	stopAllAudioPlayback,
} from "./components/ChatAudioPlaybackContext";
import {
	ChatComposer,
	type ExternalDraftRequest,
} from "./components/ChatComposer";
import { ChatMessage } from "./components/ChatMessage";
import { ChatTypingBubble } from "./components/ChatTypingBubble";

const BACK_ICON_SIZE = theme.spacing.s24;
const ICON_STROKE_WIDTH = 2;
const GRADIENT_HEIGHT = theme.spacing.s120 + theme.spacing.s72;
const COMPOSER_PADDING_BOTTOM = theme.spacing.s8;
const LIST_PADDING_BOTTOM = theme.spacing.s16;

const LINEAR_GRADIENT_COLORS = [
	theme.colors.primary,
	theme.colors.midnight,
] as const;
const GRADIENT_START = { x: 0.5, y: 0 };
const GRADIENT_END = { x: 0.5, y: 1 };
const GRADIENT_LOCATIONS = [0, 1] as const;

const LIST_CONTENT_STYLE = {
	paddingBottom: theme.spacing.s12,
	paddingTop: LIST_PADDING_BOTTOM,
} as const;

const KeyboardAvoidingBox =
	createBoxComponent<KeyboardAvoidingViewProps>(KeyboardAvoidingView);

const keyExtractor = (item: ChatUiMessage) => item.id;

export const Chat = memo(function Chat() {
	const insets = useSafeAreaInsets();
	const listRef = useRef<FlatList<ChatUiMessage>>(null);
	const [detectedPix, setDetectedPix] = useState<DetectedPix | null>(null);
	const [externalDraft, setExternalDraft] =
		useState<ExternalDraftRequest | null>(null);
	const [composerFocusTrigger, setComposerFocusTrigger] = useState(0);
	const isScreenMountedRef = useRef(true);
	const externalDraftIdRef = useRef(0);
	const { progress } = useReanimatedKeyboardAnimation();

	const {
		suggestions,
		messages,
		isSubmitting,
		isSubmittingAudio,
		isLoadingHistory,
		isRefreshingHistory,
		hasMoreHistory,
		pendingAudio,
		isRecording,
		maxDurationReached,
		notification,
		dismissNotification,
		sendTextMessage,
		startRecording,
		stopRecording,
		stopAndSendRecording,
		cancelRecording,
		discardPendingAudio,
		sendPendingAudio,
		retryFailedMessage,
		reloadHistory,
		refreshHistory,
		refreshSuggestions,
	} = useChat();

	const cancelRecordingRef = useRef(cancelRecording);
	cancelRecordingRef.current = cancelRecording;
	const reloadHistoryRef = useRef(reloadHistory);
	reloadHistoryRef.current = reloadHistory;
	const refreshSuggestionsRef = useRef(refreshSuggestions);
	refreshSuggestionsRef.current = refreshSuggestions;
	const appStateRef = useRef(AppState.currentState);

	const checkClipboardForPix = useCallback(async () => {
		const found = await readNewPixFromClipboard();
		if (
			found &&
			isScreenMountedRef.current &&
			tabPageStore.getState().activePage === "chat"
		) {
			setDetectedPix(found);
		}
	}, []);

	const checkClipboardForPixRef = useRef(checkClipboardForPix);
	checkClipboardForPixRef.current = checkClipboardForPix;

	useEffect(() => {
		isScreenMountedRef.current = true;
		return () => {
			isScreenMountedRef.current = false;
		};
	}, []);

	useFocusEffect(
		useCallback(() => {
			if (tabPageStore.getState().activePage === "chat") {
				void reloadHistoryRef.current({ minStaleMs: 30_000 });
				void refreshSuggestionsRef.current();
				void checkClipboardForPixRef.current();
			}
			return () => {
				Keyboard.dismiss();
				stopAllAudioPlayback();
				void cancelRecordingRef.current({ silent: true });
			};
		}, []),
	);

	useEffect(() => {
		const unsubscribe = tabPageStore.subscribe((state, previous) => {
			if (state.activePage === "chat" && previous.activePage !== "chat") {
				void reloadHistoryRef.current({ minStaleMs: 30_000 });
				void refreshSuggestionsRef.current();
				void checkClipboardForPixRef.current();
			} else if (previous.activePage === "chat" && state.activePage !== "chat") {
				Keyboard.dismiss();
				stopAllAudioPlayback();
				void cancelRecordingRef.current({ silent: true });
			}
		});
		return unsubscribe;
	}, []);

	useEffect(() => {
		const subscription = AppState.addEventListener("change", (nextState) => {
			const wasInactive = appStateRef.current !== "active";
			appStateRef.current = nextState;
			if (
				wasInactive &&
				nextState === "active" &&
				tabPageStore.getState().activePage === "chat"
			) {
				void reloadHistoryRef.current({ minStaleMs: 30_000 });
				void refreshSuggestionsRef.current();
				void checkClipboardForPixRef.current();
			}
		});
		return () => {
			subscription.remove();
		};
	}, []);

	const scrollToLatest = useCallback((animated = false) => {
		if (tabPageStore.getState().activePage !== "chat") {
			return;
		}
		requestAnimationFrame(() => {
			listRef.current?.scrollToOffset({ offset: 0, animated });
		});
	}, []);

	useEffect(() => {
		if (!isSubmitting || isRefreshingHistory) {
			return;
		}
		scrollToLatest(true);
	}, [isSubmitting, isRefreshingHistory, messages.length, scrollToLatest]);

	useKeyboardHandler(
		{
			onStart: (event) => {
				"worklet";
				if (event.height > 0) {
					runOnJS(scrollToLatest)(true);
				}
			},
			onEnd: (event) => {
				"worklet";
				if (event.height > 0) {
					runOnJS(scrollToLatest)(true);
				}
			},
		},
		[scrollToLatest],
	);

	const handleLoadMoreHistory = useCallback(() => {
		if (!hasMoreHistory || isRefreshingHistory || isLoadingHistory) {
			return;
		}
		void refreshHistory();
	}, [hasMoreHistory, isLoadingHistory, isRefreshingHistory, refreshHistory]);

	const composerPaddingStyle = useAnimatedStyle(
		() => ({
			paddingBottom: interpolate(
				progress.value,
				[0, 1],
				[insets.bottom + COMPOSER_PADDING_BOTTOM, COMPOSER_PADDING_BOTTOM],
			),
		}),
		[insets.bottom],
	);

	const handleSend = useCallback(
		(text: string) => {
			scrollToLatest(true);
			void sendTextMessage(text);
		},
		[scrollToLatest, sendTextMessage],
	);

	const handleSendPendingAudio = useCallback(() => {
		scrollToLatest(true);
		void sendPendingAudio();
	}, [scrollToLatest, sendPendingAudio]);

	const handleStartRecording = useCallback(() => {
		void startRecording();
	}, [startRecording]);

	const handleStopRecording = useCallback(() => {
		void stopRecording();
	}, [stopRecording]);

	const handleStopAndSendRecording = useCallback(() => {
		scrollToLatest(true);
		void stopAndSendRecording();
	}, [scrollToLatest, stopAndSendRecording]);

	const handleCancelRecording = useCallback(() => {
		void cancelRecording();
	}, [cancelRecording]);

	const handleRetryMessage = useCallback(
		(messageId: string) => {
			scrollToLatest(true);
			void retryFailedMessage(messageId);
		},
		[retryFailedMessage, scrollToLatest],
	);

	const handleApplyDetectedPix = useCallback(() => {
		if (!detectedPix || isRecording || isSubmitting) {
			return;
		}
		if (pendingAudio) {
			discardPendingAudio();
		}
		externalDraftIdRef.current += 1;
		setExternalDraft({
			id: externalDraftIdRef.current,
			text: detectedPix.draftMessage,
		});
		setComposerFocusTrigger((count) => count + 1);
		void markPixClipboardHandled(detectedPix.raw);
		setDetectedPix(null);
	}, [
		detectedPix,
		discardPendingAudio,
		isRecording,
		isSubmitting,
		pendingAudio,
	]);

	const handleDismissDetectedPix = useCallback(() => {
		if (detectedPix) {
			void markPixClipboardHandled(detectedPix.raw);
		}
		setDetectedPix(null);
	}, [detectedPix]);

	const invertedMessages = useMemo(
		() => [...messages].reverse(),
		[messages],
	);

	const renderMessage = useCallback(
		({ item }: ListRenderItemInfo<ChatUiMessage>) => (
			<ChatMessage message={item} onRetry={handleRetryMessage} />
		),
		[handleRetryMessage],
	);

	const showInitialLoader = isLoadingHistory;
	const showMessages = !isLoadingHistory;

	return (
		<ChatAudioPlaybackProvider>
			<Box backgroundColor="midnight" flex={1}>
				<StatusBar style="light" />
				<LinearGradientBox
					colors={LINEAR_GRADIENT_COLORS}
					end={GRADIENT_END}
					locations={GRADIENT_LOCATIONS}
					pointerEvents="none"
					start={GRADIENT_START}
					style={{
						height: GRADIENT_HEIGHT + insets.top,
						left: 0,
						position: "absolute",
						right: 0,
						top: 0,
					}}
				/>

				<Box flex={1} style={{ paddingTop: insets.top }}>
					<Box
						alignItems="center"
						flexDirection="row"
						paddingHorizontal="s16"
						paddingVertical="s8"
					>
						<TouchableOpacityBox
							accessibilityLabel="Voltar"
							accessibilityRole="button"
							alignItems="center"
							height={theme.spacing.s40}
							justifyContent="center"
							onPress={() => {
								tabPageStore.getState().requestPage("gastos");
							}}
							width={theme.spacing.s40}
						>
							<Icon
								color="white"
								icon="ChevronLeft"
								size={BACK_ICON_SIZE}
								strokeWidth={ICON_STROKE_WIDTH}
							/>
						</TouchableOpacityBox>
						<Box alignItems="center" flex={1} justifyContent="center">
							<Text
								color="white"
								fontWeight="semibold"
								preset="headline_18/24"
							>
								Histórico
							</Text>
						</Box>
						<Box width={theme.spacing.s40} />
					</Box>

					{detectedPix ? (
						<Animated.View
							entering={FadeInUp.duration(180)}
							exiting={FadeOutUp.duration(160)}
						>
							<Box paddingBottom="s8" paddingHorizontal="s16">
								<Box
									alignItems="center"
									backgroundColor="navy"
									borderRadius="s16"
									flexDirection="row"
									gap="s10"
									paddingLeft="s12"
									paddingRight="s8"
									paddingVertical="s10"
									style={{
										borderColor: "rgba(255, 255, 255, 0.16)",
										borderWidth: 1,
									}}
								>
									<TouchableOpacityBox
										accessibilityLabel={`${detectedPix.title} ${detectedPix.subtitle}`}
										accessibilityRole="button"
										activeOpacity={0.85}
										alignItems="center"
										flex={1}
										flexDirection="row"
										gap="s10"
										onPress={handleApplyDetectedPix}
										style={{ minWidth: 0 }}
									>
										<Box
											alignItems="center"
											backgroundColor="primary"
											borderRadius="s50"
											height={36}
											justifyContent="center"
											width={36}
										>
											<Icon
												color="white"
												icon="CircleDollarSign"
												size={18}
												strokeWidth={ICON_STROKE_WIDTH}
											/>
										</Box>
										<Box flex={1} style={{ minWidth: 0 }}>
											<Text
												color="white"
												fontWeight="semibold"
												preset="body_14/20"
											>
												{detectedPix.title}
											</Text>
											<Text
												color="whiteMuted"
												fontWeight="regular"
												numberOfLines={2}
												preset="body_12/14"
											>
												{detectedPix.subtitle}
											</Text>
										</Box>
									</TouchableOpacityBox>
									<TouchableOpacityBox
										accessibilityLabel="Dispensar sugestão de Pix"
										accessibilityRole="button"
										alignItems="center"
										height={theme.spacing.s32}
										justifyContent="center"
										onPress={handleDismissDetectedPix}
										width={theme.spacing.s32}
									>
										<Icon
											color="whiteMuted"
											icon="X"
											size={16}
											strokeWidth={ICON_STROKE_WIDTH}
										/>
									</TouchableOpacityBox>
								</Box>
							</Box>
						</Animated.View>
					) : null}

					<KeyboardAvoidingBox behavior="padding" flex={1}>
						{showInitialLoader ? (
							<Box alignItems="center" flex={1} justifyContent="center">
								<ActivityIndicator color={theme.colors.white} />
								<Text
									color="neutral__06"
									fontWeight="regular"
									marginTop="s12"
									preset="body_12/14"
								>
									Carregando histórico…
								</Text>
							</Box>
						) : null}

						{showMessages ? (
							messages.length === 0 && !isSubmitting ? (
								<Box
									alignItems="center"
									flex={1}
									justifyContent="center"
									paddingHorizontal="s32"
								>
									<Box
										alignItems="center"
										backgroundColor="whiteSubtle"
										borderRadius="s50"
										height={theme.spacing.s56}
										justifyContent="center"
										marginBottom="s16"
										width={theme.spacing.s56}
									>
										<Icon
											color="whiteMuted"
											icon="MessageCircle"
											size={theme.spacing.s24}
											strokeWidth={ICON_STROKE_WIDTH}
										/>
									</Box>
									<Text
										color="whiteMuted"
										fontWeight="regular"
										preset="body_14/20"
										textAlign="center"
									>
										Comece digitando um gasto, como "Jantar por 60 reais ontem"
									</Text>
								</Box>
							) : (
								<FlatList
									ref={listRef}
									contentContainerStyle={LIST_CONTENT_STYLE}
									data={invertedMessages}
									initialNumToRender={15}
									inverted
									keyboardDismissMode="interactive"
									keyboardShouldPersistTaps="always"
									keyExtractor={keyExtractor}
									ListFooterComponent={
										isRefreshingHistory ? (
											<Box alignItems="center" paddingVertical="s12">
												<ActivityIndicator color={theme.colors.white} />
											</Box>
										) : null
									}
									ListHeaderComponent={
										isSubmitting ? <ChatTypingBubble /> : null
									}
									maxToRenderPerBatch={10}
									onEndReached={handleLoadMoreHistory}
									onEndReachedThreshold={0.25}
									removeClippedSubviews={Platform.OS === "android"}
									renderItem={renderMessage}
									showsVerticalScrollIndicator={false}
									style={{ flex: 1 }}
									windowSize={9}
								/>
							)
						) : null}

						<Animated.View style={composerPaddingStyle}>
							<ChatComposer
								externalDraft={externalDraft}
								focusTrigger={composerFocusTrigger}
								isRecording={isRecording}
								isSubmitting={isSubmitting}
								isSubmittingAudio={isSubmittingAudio}
								maxDurationReached={maxDurationReached}
								maxRecordingDurationMs={MAX_RECORDING_DURATION_MS}
								onCancelRecording={handleCancelRecording}
								onDiscardPendingAudio={discardPendingAudio}
								onSend={handleSend}
								onSendPendingAudio={handleSendPendingAudio}
								onStartRecording={handleStartRecording}
								onStopAndSendRecording={handleStopAndSendRecording}
								onStopRecording={handleStopRecording}
								pendingAudio={pendingAudio}
								suggestions={suggestions}
							/>
						</Animated.View>
					</KeyboardAvoidingBox>
				</Box>

				{notification ? (
					<Animated.View
						entering={FadeInUp.duration(180)}
						exiting={FadeOutUp.duration(160)}
						key={notification.id}
						style={{
							left: theme.spacing.s16,
							position: "absolute",
							right: theme.spacing.s16,
							top: insets.top + theme.spacing.s56,
							zIndex: theme.zIndices.overlay,
						}}
					>
						<TouchableOpacityBox
							accessibilityLabel={notification.message}
							accessibilityRole="alert"
							activeOpacity={0.9}
							alignItems="center"
							backgroundColor="error"
							borderRadius="s16"
							flexDirection="row"
							gap="s10"
							onPress={dismissNotification}
							paddingHorizontal="s14"
							paddingVertical="s12"
						>
							<Icon
								color="white"
								icon="CircleAlert"
								size={18}
								strokeWidth={ICON_STROKE_WIDTH}
							/>
							<Text
								color="white"
								flex={1}
								fontWeight="medium"
								preset="body_14/20"
							>
								{notification.message}
							</Text>
						</TouchableOpacityBox>
					</Animated.View>
				) : null}
			</Box>
		</ChatAudioPlaybackProvider>
	);
});
