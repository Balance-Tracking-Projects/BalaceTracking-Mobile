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

type FilterEntriesModalProps = {
	visible: boolean;
	categories: string[];
	selectedCategory: string | null;
	onSelect: (category: string | null) => void;
	onClose: () => void;
};

export function FilterEntriesModal({
	visible,
	categories,
	selectedCategory,
	onSelect,
	onClose,
}: FilterEntriesModalProps) {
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

	const options: { value: string | null; label: string }[] = [
		{ value: null, label: "Todas" },
		...categories.map((category) => ({ value: category, label: category })),
	];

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
								Filtrar por categoria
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
							{options.map((option, index) => {
								const isSelected = option.value === selectedCategory;

								return (
									<TouchableOpacityBox
										accessibilityRole="button"
										accessibilityState={{ selected: isSelected }}
										activeOpacity={0.85}
										backgroundColor={isSelected ? "surfaceMuted" : "transparent"}
										key={option.label}
										onPress={() => onSelect(option.value)}
										paddingHorizontal="s16"
										paddingVertical="s16"
										style={
											index < options.length - 1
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
