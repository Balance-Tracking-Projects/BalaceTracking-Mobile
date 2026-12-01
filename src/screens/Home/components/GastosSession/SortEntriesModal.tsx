import { useEffect } from "react";
import { Modal, Pressable, StyleSheet } from "react-native";
import Animated, {
	useAnimatedStyle,
	useSharedValue,
	withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Icon } from "@components/Icon";
import { Text } from "@components/Text";
import { theme } from "@theme/theme";

const HANDLE_WIDTH = theme.spacing.s40;
const HANDLE_HEIGHT = theme.spacing.s4;
const ICON_STROKE_WIDTH = 2;
const SHEET_ANIMATION_MS = 220;

export type SortOption = "recente" | "antigo" | "maior" | "menor";

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
	{ value: "recente", label: "Recente" },
	{ value: "antigo", label: "Antigo" },
	{ value: "maior", label: "Maior" },
	{ value: "menor", label: "Menor" },
];

type SortEntriesModalProps = {
	visible: boolean;
	selected: SortOption;
	onSelect: (option: SortOption) => void;
	onClose: () => void;
};

export function SortEntriesModal({
	visible,
	selected,
	onSelect,
	onClose,
}: SortEntriesModalProps) {
	const insets = useSafeAreaInsets();
	const sheetTranslateY = useSharedValue(48);
	const overlayOpacity = useSharedValue(0);

	useEffect(() => {
		if (!visible) {
			sheetTranslateY.value = 48;
			overlayOpacity.value = 0;
			return;
		}

		overlayOpacity.value = withTiming(1, { duration: SHEET_ANIMATION_MS });
		sheetTranslateY.value = withTiming(0, { duration: SHEET_ANIMATION_MS });
	}, [overlayOpacity, sheetTranslateY, visible]);

	const sheetStyle = useAnimatedStyle(() => ({
		transform: [{ translateY: sheetTranslateY.value }],
	}));

	const overlayStyle = useAnimatedStyle(() => ({
		opacity: overlayOpacity.value,
	}));

	return (
		<Modal
			animationType="none"
			onRequestClose={onClose}
			statusBarTranslucent
			transparent
			visible={visible}
		>
			<Box flex={1} justifyContent="flex-end">
				<Animated.View style={[StyleSheet.absoluteFill, overlayStyle]}>
					<Pressable onPress={onClose} style={StyleSheet.absoluteFill}>
						<Box
							pointerEvents="none"
							style={[
								StyleSheet.absoluteFill,
								{ backgroundColor: "rgba(9, 34, 56, 0.45)" },
							]}
						/>
					</Pressable>
				</Animated.View>

				<Animated.View style={sheetStyle}>
					<Box
						backgroundColor="surface"
						borderTopLeftRadius="s28"
						borderTopRightRadius="s28"
						gap="s20"
						paddingHorizontal="s20"
						paddingTop="s12"
						style={{
							paddingBottom: Math.max(insets.bottom, theme.spacing.s24),
						}}
					>
						<Box alignItems="center" marginBottom="s4">
							<Box
								backgroundColor="border"
								borderRadius="s50"
								height={HANDLE_HEIGHT}
								width={HANDLE_WIDTH}
							/>
						</Box>

						<Box
							alignItems="center"
							flexDirection="row"
							justifyContent="space-between"
						>
							<Text color="textPrimary" fontWeight="bold" preset="headline_20/25">
								Ordenar por
							</Text>
							<TouchableOpacityBox
								accessibilityLabel="Fechar"
								accessibilityRole="button"
								alignItems="center"
								height={theme.spacing.s40}
								justifyContent="center"
								onPress={onClose}
								width={theme.spacing.s40}
							>
								<Icon
									color="textSecondary"
									icon="X"
									size={theme.spacing.s20}
									strokeWidth={ICON_STROKE_WIDTH}
								/>
							</TouchableOpacityBox>
						</Box>

						<Box
							backgroundColor="surface"
							borderRadius="s20"
							overflow="hidden"
							style={{
								borderColor: theme.colors.border,
								borderWidth: 1,
							}}
						>
							{SORT_OPTIONS.map((option, index) => {
								const isSelected = option.value === selected;

								return (
									<TouchableOpacityBox
										accessibilityRole="button"
										accessibilityState={{ selected: isSelected }}
										activeOpacity={0.85}
										backgroundColor={isSelected ? "surfaceMuted" : "transparent"}
										key={option.value}
										onPress={() => onSelect(option.value)}
										paddingHorizontal="s16"
										paddingVertical="s16"
										style={
											index < SORT_OPTIONS.length - 1
												? {
														borderBottomColor: theme.colors.border,
														borderBottomWidth: StyleSheet.hairlineWidth,
													}
												: undefined
										}
									>
										<Text
											color={isSelected ? "primary" : "textPrimary"}
											fontWeight={isSelected ? "semibold" : "medium"}
											preset="body_14/20"
										>
											{option.label}
										</Text>
									</TouchableOpacityBox>
								);
							})}
						</Box>
					</Box>
				</Animated.View>
			</Box>
		</Modal>
	);
}
