import { useCallback, useEffect, useRef, useState } from "react";
import {
	type NativeScrollEvent,
	type NativeSyntheticEvent,
	ScrollView,
	useWindowDimensions,
} from "react-native";

import { Box } from "@components/Box";
import { AppTabBar } from "@routes/AppTabBar";
import { Chat } from "@screens/Chat";
import { Contas } from "@screens/Contas";
import { Home } from "@screens/Home";
import { User } from "@screens/User";
import {
	getTabPageIndex,
	TAB_PAGE_ORDER,
	tabPageStore,
	type TabPageId,
} from "@store/tabPageStore";

const PAGES = [Chat, Home, Contas, User] as const;

export function AppPager() {
	const { width: windowWidth } = useWindowDimensions();
	const pagerRef = useRef<ScrollView>(null);
	const activePage = tabPageStore((state) => state.activePage);
	const requestId = tabPageStore((state) => state.requestId);
	const isSyncingFromTabRef = useRef(false);
	const seenRequestIdRef = useRef(requestId);
	const didInitialScrollRef = useRef(false);
	const [showTabBar, setShowTabBar] = useState(
		() => tabPageStore.getState().activePage !== "chat",
	);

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
			setShowTabBar(false);
			return;
		}

		const timeoutId = setTimeout(
			() => {
				setShowTabBar(true);
			},
			requestId > 0 ? 280 : 0,
		);

		return () => clearTimeout(timeoutId);
	}, [activePage, requestId]);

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

	return (
		<Box flex={1}>
			<ScrollView
				directionalLockEnabled
				horizontal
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
				scrollEventThrottle={16}
				showsHorizontalScrollIndicator={false}
				style={{ flex: 1 }}
			>
				{PAGES.map((Page) => (
					<Box flex={1} key={Page.name} style={{ width: windowWidth }}>
						<Page />
					</Box>
				))}
			</ScrollView>
			{showTabBar ? <AppTabBar /> : null}
		</Box>
	);
}
