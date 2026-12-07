import { useFocusEffect } from "@react-navigation/native";
import { type ComponentType, memo, useCallback, useEffect, useRef, useState } from "react";
import {
	Alert,
	BackHandler,
	type NativeScrollEvent,
	type NativeSyntheticEvent,
	ScrollView,
	useWindowDimensions,
} from "react-native";
import Animated, {
	useAnimatedStyle,
	useSharedValue,
	withTiming,
} from "react-native-reanimated";

import { Box } from "@components/Box";
import { AppTabBar } from "@routes/AppTabBar";
import { Chat } from "@screens/Chat";
import { Contas } from "@screens/Contas";
import { Finances } from "@screens/Finances";
import { Home } from "@screens/Home";
import { User } from "@screens/User";
import {
	getTabPageIndex,
	TAB_PAGE_ORDER,
	tabPageStore,
	type TabPageId,
} from "@store/tabPageStore";
import { theme } from "@theme/theme";

const FinancesTab = memo(function FinancesTab() {
	return <Finances embedded />;
});

const PAGE_COMPONENTS: Record<TabPageId, ComponentType> = {
	chat: Chat,
	gastos: Home,
	contas: Contas,
	financas: FinancesTab,
	user: User,
};

type TabPageSlotProps = {
	pageId: TabPageId;
	width: number;
	mounted: boolean;
};

const TabPageSlot = memo(function TabPageSlot({
	pageId,
	width,
	mounted,
}: TabPageSlotProps) {
	const Page = PAGE_COMPONENTS[pageId];
	return (
		<Box flex={1} style={{ width }}>
			{mounted ? <Page /> : null}
		</Box>
	);
});
const TAB_BAR_ANIMATION_MS = 280;
const TAB_BAR_HIDDEN_TRANSLATE_Y = theme.spacing.s100;

export function AppPager() {
	const { width: windowWidth } = useWindowDimensions();
	const pagerRef = useRef<ScrollView>(null);
	const activePage = tabPageStore((state) => state.activePage);
	const pendingPage = tabPageStore((state) => state.pendingPage);
	const requestId = tabPageStore((state) => state.requestId);
	const [mountedPages, setMountedPages] = useState<Set<TabPageId>>(
		() => new Set([tabPageStore.getState().activePage]),
	);
	const isSyncingFromTabRef = useRef(false);
	const seenRequestIdRef = useRef(requestId);
	const didInitialScrollRef = useRef(false);
	const tabBarTranslateY = useSharedValue(
		activePage === "chat" ? TAB_BAR_HIDDEN_TRANSLATE_Y : 0,
	);

	useEffect(() => {
		if (!pendingPage) {
			return;
		}
		const target = tabPageStore.getState().consumePendingPage();
		if (target) {
			tabPageStore.getState().requestPage(target);
		}
	}, [pendingPage]);

	useEffect(() => {
		setMountedPages((current) => {
			if (current.has(activePage)) {
				return current;
			}
			const next = new Set(current);
			next.add(activePage);
			return next;
		});
	}, [activePage]);

	const scrollToPage = useCallback(
		(page: TabPageId, animated: boolean) => {
			const index = getTabPageIndex(page);
			pagerRef.current?.scrollTo({
				x: Math.max(0, index) * windowWidth,
				y: 0,
				animated,
			});
		},
		[windowWidth],
	);

	useEffect(() => {
		const animated = requestId !== seenRequestIdRef.current && requestId > 0;
		seenRequestIdRef.current = requestId;
		isSyncingFromTabRef.current = animated;
		scrollToPage(activePage, animated);
		const timeoutId = setTimeout(() => {
			isSyncingFromTabRef.current = false;
		}, 350);
		return () => clearTimeout(timeoutId);
	}, [activePage, requestId, scrollToPage]);

	useEffect(() => {
		if (activePage === "chat") {
			tabBarTranslateY.value = withTiming(TAB_BAR_HIDDEN_TRANSLATE_Y, {
				duration: TAB_BAR_ANIMATION_MS,
			});
			return;
		}

		const delay = requestId > 0 ? TAB_BAR_ANIMATION_MS : 0;
		const timeoutId = setTimeout(() => {
			tabBarTranslateY.value = withTiming(0, {
				duration: TAB_BAR_ANIMATION_MS,
			});
		}, delay);

		return () => clearTimeout(timeoutId);
	}, [activePage, requestId, tabBarTranslateY]);

	const tabBarAnimatedStyle = useAnimatedStyle(() => ({
		transform: [{ translateY: tabBarTranslateY.value }],
	}));

	const handleMomentumScrollEnd = useCallback(
		(event: NativeSyntheticEvent<NativeScrollEvent>) => {
			if (isSyncingFromTabRef.current) {
				return;
			}

			const offsetX = event.nativeEvent.contentOffset.x;
			const index = Math.round(offsetX / windowWidth);
			const page = TAB_PAGE_ORDER[index];

			if (page) {
				tabPageStore.getState().syncPage(page);
			}
		},
		[windowWidth],
	);

	useFocusEffect(
		useCallback(() => {
			const subscription = BackHandler.addEventListener(
				"hardwareBackPress",
				() => {
					const currentPage = tabPageStore.getState().activePage;

					if (currentPage === "chat") {
						tabPageStore.getState().requestPage("gastos");
						return true;
					}

					if (
						currentPage === "gastos" ||
						currentPage === "contas" ||
						currentPage === "financas" ||
						currentPage === "user"
					) {
						Alert.alert("Sair do aplicativo", "Deseja sair do Balancio?", [
							{ text: "Cancelar", style: "cancel" },
							{
								text: "Sair",
								onPress: () => {
									BackHandler.exitApp();
								},
							},
						]);
						return true;
					}

					return false;
				},
			);

			return () => {
				subscription.remove();
			};
		}, []),
	);

	return (
		<Box flex={1}>
			<ScrollView
				directionalLockEnabled
				horizontal
				keyboardShouldPersistTaps="always"
				nestedScrollEnabled
				onMomentumScrollEnd={handleMomentumScrollEnd}
				onLayout={() => {
					if (didInitialScrollRef.current) {
						return;
					}

					didInitialScrollRef.current = true;
					scrollToPage(tabPageStore.getState().activePage, false);
				}}
				pagingEnabled
				ref={pagerRef}
				scrollEnabled={false}
				scrollEventThrottle={16}
				showsHorizontalScrollIndicator={false}
				style={{ flex: 1 }}
			>
				{TAB_PAGE_ORDER.map((pageId) => (
					<TabPageSlot
						key={pageId}
						mounted={mountedPages.has(pageId)}
						pageId={pageId}
						width={windowWidth}
					/>
				))}
			</ScrollView>
			<Animated.View
				pointerEvents={activePage === "chat" ? "none" : "box-none"}
				style={[
					{
						bottom: 0,
						left: 0,
						position: "absolute",
						right: 0,
					},
					tabBarAnimatedStyle,
				]}
			>
				<AppTabBar />
			</Animated.View>
		</Box>
	);
}
