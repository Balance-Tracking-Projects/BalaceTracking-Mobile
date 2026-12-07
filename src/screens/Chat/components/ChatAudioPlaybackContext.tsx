import { useEffect, type ReactNode } from "react";
import {
	createAudioPlayer,
	setAudioModeAsync,
	type AudioPlayer,
	type AudioStatus,
} from "expo-audio";
import { create } from "zustand";

type ChatAudioPlaybackState = {
	activeMessageId: string | null;
	isPlaying: boolean;
	currentTime: number;
	duration: number;
};

const INITIAL_STATE: ChatAudioPlaybackState = {
	activeMessageId: null,
	isPlaying: false,
	currentTime: 0,
	duration: 0,
};

export const chatAudioPlaybackStore = create<ChatAudioPlaybackState>(
	() => INITIAL_STATE,
);

let sharedPlayer: AudioPlayer | null = null;
let statusSubscription: { remove: () => void } | null = null;
let loadedMessageId: string | null = null;
let loadedAudioUri: string | null = null;

function releasePlayer() {
	try {
		statusSubscription?.remove();
	} catch {
		// ignore
	}
	statusSubscription = null;

	try {
		sharedPlayer?.pause();
	} catch {
		// ignore
	}

	try {
		sharedPlayer?.remove();
	} catch {
		// ignore
	}

	sharedPlayer = null;
	loadedMessageId = null;
	loadedAudioUri = null;
}

export function stopAllAudioPlayback() {
	releasePlayer();
	chatAudioPlaybackStore.setState(INITIAL_STATE);
}

export async function toggleAudioPlayback(
	messageId: string,
	audioUri: string,
	fallbackDurationSeconds = 0,
): Promise<void> {
	try {
		await setAudioModeAsync({
			allowsRecording: false,
			playsInSilentMode: true,
		});

		const currentState = chatAudioPlaybackStore.getState();

		if (
			sharedPlayer &&
			loadedMessageId === messageId &&
			loadedAudioUri === audioUri
		) {
			if (currentState.isPlaying) {
				sharedPlayer.pause();
				chatAudioPlaybackStore.setState({ isPlaying: false });
				return;
			}

			const effectiveDuration =
				currentState.duration > 0
					? currentState.duration
					: fallbackDurationSeconds;

			if (
				effectiveDuration > 0 &&
				currentState.currentTime >= effectiveDuration - 0.05
			) {
				await sharedPlayer.seekTo(0);
				chatAudioPlaybackStore.setState({ currentTime: 0 });
			}

			chatAudioPlaybackStore.setState({
				activeMessageId: messageId,
				isPlaying: true,
			});
			sharedPlayer.play();
			return;
		}

		releasePlayer();

		const player = createAudioPlayer(
			{ uri: audioUri },
			{ updateInterval: 200 },
		);
		sharedPlayer = player;
		loadedMessageId = messageId;
		loadedAudioUri = audioUri;

		chatAudioPlaybackStore.setState({
			activeMessageId: messageId,
			isPlaying: true,
			currentTime: 0,
			duration: fallbackDurationSeconds,
		});

		statusSubscription = player.addListener(
			"playbackStatusUpdate",
			(status: AudioStatus) => {
				if (loadedMessageId !== messageId) {
					return;
				}

				if (status.didJustFinish) {
					void player.seekTo(0).catch(() => undefined);
					chatAudioPlaybackStore.setState({
						activeMessageId: null,
						isPlaying: false,
						currentTime: 0,
						duration:
							status.duration > 0 ? status.duration : fallbackDurationSeconds,
					});
					return;
				}

				chatAudioPlaybackStore.setState({
					isPlaying: status.playing,
					currentTime: status.currentTime,
					duration:
						status.duration > 0 ? status.duration : fallbackDurationSeconds,
				});
			},
		);

		player.play();
	} catch {
		stopAllAudioPlayback();
	}
}

export function ChatAudioPlaybackProvider({
	children,
}: {
	children: ReactNode;
}) {
	useEffect(() => {
		return () => {
			stopAllAudioPlayback();
		};
	}, []);

	return <>{children}</>;
}
