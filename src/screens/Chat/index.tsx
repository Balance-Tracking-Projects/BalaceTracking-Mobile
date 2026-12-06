import { useCallback, useEffect, useRef, useState } from "react";
import { StatusBar } from "expo-status-bar";
import {
	useFocusEffect,
} from "@react-navigation/native";
import {
	ActivityIndicator,
	AppState,
	Keyboard,
	type NativeScrollEvent,
	type NativeSyntheticEvent,
	RefreshControl,
	ScrollView,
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
import { MAX_RECORDING_DURATION_MS, useChat } from "@hooks/useChat";
import { tabPageStore } from "@store/tabPageStore";
import { theme } from "@theme/theme";
import {
	type DetectedPix,
	markPixClipboardHandled,
	readNewPixFromClipboard,
} from "@utils/pixClipboardParser";

import { ChatAudioPlaybackProvider } from "./components/ChatAudioPlaybackContext";
import { ChatComposer } from "./components/ChatComposer";
import { ChatMessage } from "./components/ChatMessage";
import { ChatTypingBubble } from "./components/ChatTypingBubble";

const BACK_ICON_SIZE = theme.spacing.s24;
const ICON_STROKE_WIDTH = 2;
const GRADIENT_HEIGHT = theme.spacing.s120 + theme.spacing.s72;
const COMPOSER_PADDING_BOTTOM = theme.spacing.s8;
const LIST_PADDING_BOTTOM = theme.spacing.s16;
const NEAR_BOTTOM_THRESHOLD = 80;

const KeyboardAvoidingBox =
	createBoxComponent<KeyboardAvoidingViewProps>(KeyboardAvoidingView);

type PendingPrependAdjust = {
	offset: number;
	contentHeight: number;
};

export function Chat() {
	const insets = useSafeAreaInsets();
	const scrollRef = useRef<ScrollView>(null);
	/** Só cola no fim em entrada / envio / teclado — nunca após refresh. */
	const stickToBottomRef = useRef(true);
	const needsInitialPinRef = useRef(true);
	const contentHeightRef = useRef(0);
	const scrollOffsetRef = useRef(0);
	const pendingPrependAdjustRef = useRef<PendingPrependAdjust | null>(null);
	const [isListPinned, setIsListPinned] = useState(false);
	const [detectedPix, setDetectedPix] = useState<DetectedPix | null>(null);
	const [composerFocusTrigger, setComposerFocusTrigger] = useState(0);
	const isScreenMountedRef = useRef(true);
	const { progress } = useReanimatedKeyboardAnimation();

	const {
		draft,
		setDraft,
		suggestions,
		messages,
		isSubmitting,
		isSubmittingAudio,
		isLoadingHistory,
		isRefreshingHistory,
		hasMoreHistory,
		pendingAudio,
		isRecording,
		recordingDurationMs,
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
				void reloadHistoryRef.current();
				void refreshSuggestionsRef.current();
				void checkClipboardForPixRef.current();
			}
			return () => {
				Keyboard.dismiss();
				void cancelRecordingRef.current({ silent: true });
			};
		}, []),
	);

	useEffect(() => {
		const unsubscribe = tabPageStore.subscribe((state, previous) => {
			if (state.activePage === "chat" && previous.activePage !== "chat") {
				stickToBottomRef.current = true;
				pendingPrependAdjustRef.current = null;
				void reloadHistoryRef.current();
				void refreshSuggestionsRef.current();
				void checkClipboardForPixRef.current();
			} else if (previous.activePage === "chat" && state.activePage !== "chat") {
				Keyboard.dismiss();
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
				void reloadHistoryRef.current();
				void refreshSuggestionsRef.current();
				void checkClipboardForPixRef.current();
			}
		});
		return () => {
			subscription.remove();
		};
	}, []);

	const scrollToLatest = useCallback((animated = false) => {
		requestAnimationFrame(() => {
			scrollRef.current?.scrollToEnd({ animated });
		});
	}, []);

	const pinToBottomSilently = useCallback(() => {
		scrollToLatest(false);
		requestAnimationFrame(() => {
			scrollToLatest(false);
			needsInitialPinRef.current = false;
			stickToBottomRef.current = true;
			setIsListPinned(true);
		});
	}, [scrollToLatest]);

	const restoreScrollAfterPrepend = useCallback((nextContentHeight: number) => {
		const pending = pendingPrependAdjustRef.current;
		if (!pending) {
			return false;
		}

		const delta = nextContentHeight - pending.contentHeight;
		if (delta <= 0) {
			return false;
		}

		const nextOffset = Math.max(0, pending.offset + delta);
		pendingPrependAdjustRef.current = null;
		scrollOffsetRef.current = nextOffset;
		scrollRef.current?.scrollTo({ y: nextOffset, animated: false });
		return true;
	}, []);

	useFocusEffect(
		useCallback(() => {
			stickToBottomRef.current = true;
			pendingPrependAdjustRef.current = null;

			// Evita sumir as mensagens (opacity 0) ao voltar de telas como
			// Gerenciar categorias — só esconde no pin inicial sem histórico.
			if (messages.length > 0) {
				needsInitialPinRef.current = false;
				pinToBottomSilently();
				return;
			}

			needsInitialPinRef.current = true;
			setIsListPinned(false);
		}, [messages.length, pinToBottomSilently]),
	);

	useEffect(() => {
		if (isLoadingHistory || isRefreshingHistory) {
			return;
		}

		if (needsInitialPinRef.current) {
			pinToBottomSilently();
		}
	}, [
		isLoadingHistory,
		isRefreshingHistory,
		messages.length,
		pinToBottomSilently,
	]);

	useEffect(() => {
		if (isRefreshingHistory) {
			return;
		}

		if (pendingPrependAdjustRef.current) {
			const restored = restoreScrollAfterPrepend(contentHeightRef.current);
			if (!restored) {
				pendingPrependAdjustRef.current = null;
			}
		}
	}, [isRefreshingHistory, restoreScrollAfterPrepend]);

	useEffect(() => {
		if (!isSubmitting || isRefreshingHistory || pendingPrependAdjustRef.current) {
			return;
		}

		stickToBottomRef.current = true;
		scrollToLatest(true);
	}, [isSubmitting, isRefreshingHistory, messages, scrollToLatest]);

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

	const handleContentSizeChange = useCallback(
		(_width: number, height: number) => {
			contentHeightRef.current = height;

			if (restoreScrollAfterPrepend(height)) {
				return;
			}

			if (pendingPrependAdjustRef.current || isRefreshingHistory) {
				return;
			}

			if (needsInitialPinRef.current && !isLoadingHistory) {
				pinToBottomSilently();
				return;
			}

			if (stickToBottomRef.current) {
				scrollToLatest(false);
			}
		},
		[
			isLoadingHistory,
			isRefreshingHistory,
			pinToBottomSilently,
			restoreScrollAfterPrepend,
			scrollToLatest,
		],
	);

	const handleScroll = useCallback(
		(event: NativeSyntheticEvent<NativeScrollEvent>) => {
			const { contentOffset, contentSize, layoutMeasurement } =
				event.nativeEvent;

			scrollOffsetRef.current = contentOffset.y;
			contentHeightRef.current = contentSize.height;

			if (
				isRefreshingHistory ||
				needsInitialPinRef.current ||
				pendingPrependAdjustRef.current
			) {
				return;
			}

			const distanceFromBottom =
				contentSize.height - layoutMeasurement.height - contentOffset.y;

			stickToBottomRef.current = distanceFromBottom <= NEAR_BOTTOM_THRESHOLD;
		},
		[isRefreshingHistory],
	);

	const handleRefresh = useCallback(() => {
		if (!hasMoreHistory || isRefreshingHistory) {
			return;
		}

		stickToBottomRef.current = false;
		pendingPrependAdjustRef.current = {
			offset: scrollOffsetRef.current,
			contentHeight: contentHeightRef.current,
		};
		void refreshHistory();
	}, [hasMoreHistory, isRefreshingHistory, refreshHistory]);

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

	const handleSend = useCallback(() => {
		stickToBottomRef.current = true;
		void sendTextMessage();
	}, [sendTextMessage]);

	const handleSendPendingAudio = useCallback(() => {
		stickToBottomRef.current = true;
		void sendPendingAudio();
	}, [sendPendingAudio]);

	const handleStartRecording = useCallback(() => {
		stickToBottomRef.current = true;
		void startRecording();
	}, [startRecording]);

	const handleStopRecording = useCallback(() => {
		stickToBottomRef.current = true;
		void stopRecording();
	}, [stopRecording]);

	const handleStopAndSendRecording = useCallback(() => {
		stickToBottomRef.current = true;
		void stopAndSendRecording();
	}, [stopAndSendRecording]);

	const handleCancelRecording = useCallback(() => {
		void cancelRecording();
	}, [cancelRecording]);

	const handleRetryMessage = useCallback(
		(messageId: string) => {
			stickToBottomRef.current = true;
			void retryFailedMessage(messageId);
		},
		[retryFailedMessage],
	);

	const handleApplyDetectedPix = useCallback(() => {
		if (!detectedPix || isRecording || isSubmitting) {
			return;
		}
		if (pendingAudio) {
			discardPendingAudio();
		}
		setDraft(detectedPix.draftMessage);
		setComposerFocusTrigger((count) => count + 1);
		void markPixClipboardHandled(detectedPix.raw);
		setDetectedPix(null);
	}, [
		detectedPix,
		discardPendingAudio,
		isRecording,
		isSubmitting,
		pendingAudio,
		setDraft,
	]);

	const handleDismissDetectedPix = useCallback(() => {
		if (detectedPix) {
			void markPixClipboardHandled(detectedPix.raw);
		}
		setDetectedPix(null);
	}, [detectedPix]);

	const showInitialLoader = isLoadingHistory;
	const showMessages = !isLoadingHistory;
	const messagesVisible = isListPinned || isRefreshingHistory;

	return (
		<ChatAudioPlaybackProvider>
			<Box backgroundColor="midnight" flex={1}>
				<StatusBar style="light" />
				<LinearGradientBox
					colors={[theme.colors.primary, theme.colors.midnight]}
					end={{ x: 0.5, y: 1 }}
					locations={[0, 1]}
					pointerEvents="none"
					start={{ x: 0.5, y: 0 }}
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
							<ScrollView
								alwaysBounceVertical
								bounces
								contentContainerStyle={{
									flexGrow: 1,
									justifyContent:
										messages.length === 0 ? "center" : "flex-end",
									paddingBottom: LIST_PADDING_BOTTOM,
								}}
								keyboardDismissMode="interactive"
								keyboardShouldPersistTaps="always"
								nestedScrollEnabled
								maintainVisibleContentPosition={{
									autoscrollToTopThreshold: 0,
									minIndexForVisible: 0,
								}}
								onContentSizeChange={handleContentSizeChange}
								onScroll={handleScroll}
								ref={scrollRef}
								refreshControl={
									<RefreshControl
										colors={[theme.colors.white]}
										enabled={hasMoreHistory}
										onRefresh={handleRefresh}
										progressBackgroundColor={theme.colors.navy}
										refreshing={isRefreshingHistory}
										tintColor={theme.colors.white}
									/>
								}
								scrollEventThrottle={16}
								showsVerticalScrollIndicator={false}
								style={{ flex: 1, opacity: messagesVisible ? 1 : 0 }}
							>
								<Box paddingTop="s12" style={{ flexGrow: 1 }}>
									{messages.length === 0 ? (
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
										messages.map((message) => (
											<ChatMessage
												key={message.id}
												message={message}
												onRetry={handleRetryMessage}
											/>
										))
									)}
									{isSubmitting ? <ChatTypingBubble /> : null}
								</Box>
							</ScrollView>
						) : null}

						<Animated.View style={composerPaddingStyle}>
							<ChatComposer
								focusTrigger={composerFocusTrigger}
								isRecording={isRecording}
								isSubmitting={isSubmitting}
								isSubmittingAudio={isSubmittingAudio}
								maxDurationReached={maxDurationReached}
								maxRecordingDurationMs={MAX_RECORDING_DURATION_MS}
								onCancelRecording={handleCancelRecording}
								onChangeText={setDraft}
								onDiscardPendingAudio={discardPendingAudio}
								onSelectSuggestion={setDraft}
								onSend={handleSend}
								onSendPendingAudio={handleSendPendingAudio}
								onStartRecording={handleStartRecording}
								onStopAndSendRecording={handleStopAndSendRecording}
								onStopRecording={handleStopRecording}
								pendingAudio={pendingAudio}
								recordingDurationMs={recordingDurationMs}
								suggestions={suggestions}
								value={draft}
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
}
