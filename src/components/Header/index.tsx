import { Box, BoxProps, TouchableOpacityBox } from "@components/Box";
import { Icon } from "@components/Icon";
import { ProgressBar } from "@components/ProgressBar";
import { Text, TextProps } from "@components/Text";
import { theme, ThemeColors } from "@theme/theme";

const BACK_ICON_SIZE = theme.spacing.s24;
const CLOSE_ICON_SIZE = theme.spacing.s24;
const ICON_STROKE_WIDTH = 2;

type HeaderPreset = "default" | "color";
type HeaderVariant =
	| "default"
	| "progress"
	| "goBack"
	| "progressAndGoBack"
	| "goBackAndClose";
type HeaderButtonColor = "black" | "white";

type HeaderProps = BoxProps & {
	preset?: HeaderPreset;
	variant?: HeaderVariant;
	onGoBack?: () => void;
	onPressClose?: () => void;
	buttonClose?: boolean;
	colorButtons?: HeaderButtonColor;
	colorTextSkip?: HeaderButtonColor;
	colorTitleHeader?: HeaderButtonColor;
	titleHeader?: string;
	skip?: boolean;
	onSkip?: () => void;
	textSkip?: string;
	progressCurrent?: number;
	progressTotal?: number;
	disabled?: boolean;
};

type HeaderPresetStyle = {
	container: Pick<BoxProps, "backgroundColor">;
	text?: Pick<TextProps, "color">;
	showGoBack?: boolean;
	showProgress?: boolean;
	showClose?: boolean;
};

const BUTTON_COLOR_MAP: Record<HeaderButtonColor, ThemeColors> = {
	black: "textSecondary",
	white: "white",
};

const headerPresets: Record<
	HeaderPreset,
	Record<HeaderVariant, HeaderPresetStyle>
> = {
	default: {
		default: {
			container: { backgroundColor: "transparent" },
			text: { color: "textPrimary" },
		},
		goBack: {
			container: { backgroundColor: "transparent" },
			text: { color: "textPrimary" },
			showGoBack: true,
		},
		progress: {
			container: { backgroundColor: "transparent" },
			text: { color: "textPrimary" },
			showProgress: true,
		},
		progressAndGoBack: {
			container: { backgroundColor: "transparent" },
			text: { color: "textPrimary" },
			showGoBack: true,
			showProgress: true,
		},
		goBackAndClose: {
			container: { backgroundColor: "transparent" },
			text: { color: "textPrimary" },
			showGoBack: true,
			showClose: true,
		},
	},
	color: {
		default: {
			container: { backgroundColor: "primary" },
			text: { color: "white" },
		},
		goBack: {
			container: { backgroundColor: "primary" },
			text: { color: "white" },
			showGoBack: true,
		},
		progress: {
			container: { backgroundColor: "primary" },
			text: { color: "white" },
			showProgress: true,
		},
		progressAndGoBack: {
			container: { backgroundColor: "primary" },
			text: { color: "white" },
			showGoBack: true,
			showProgress: true,
		},
		goBackAndClose: {
			container: { backgroundColor: "primary" },
			text: { color: "white" },
			showGoBack: true,
			showClose: true,
		},
	},
};

export function Header({
	preset = "default",
	variant = "default",
	onGoBack,
	onPressClose,
	buttonClose = false,
	colorButtons,
	titleHeader,
	colorTitleHeader = "black",
	skip = false,
	onSkip,
	textSkip = "Pular",
	colorTextSkip = "black",
	progressCurrent = 0,
	progressTotal = 1,
	disabled = false,
	...boxProps
}: HeaderProps) {
	const current = headerPresets[preset][variant];
	const resolvedColorButtons: HeaderButtonColor =
		colorButtons ?? (preset === "color" ? "white" : "black");
	const buttonThemeColor = BUTTON_COLOR_MAP[resolvedColorButtons];
	const titleColor = current.text?.color ?? BUTTON_COLOR_MAP[colorTitleHeader];
	const skipColor = BUTTON_COLOR_MAP[colorTextSkip];
	const showGoBack = Boolean(current.showGoBack);
	const showProgress = Boolean(current.showProgress);
	const showClose = Boolean(current.showClose) || buttonClose;

	const goBackButton = (
		<TouchableOpacityBox
			accessibilityLabel="Voltar"
			accessibilityRole="button"
			alignItems="center"
			disabled={disabled}
			flexDirection="row"
			gap="s4"
			onPress={onGoBack}
			paddingVertical="s8"
		>
			<Icon
				color={buttonThemeColor}
				icon="ChevronLeft"
				size={BACK_ICON_SIZE}
				strokeWidth={ICON_STROKE_WIDTH}
			/>
			<Text color={buttonThemeColor} fontWeight="medium" preset="body_14/20">
				Voltar
			</Text>
		</TouchableOpacityBox>
	);

	const closeButton = (
		<TouchableOpacityBox
			accessibilityLabel="Fechar"
			accessibilityRole="button"
			disabled={disabled}
			onPress={onPressClose}
			padding="s4"
		>
			<Icon
				color={buttonThemeColor}
				icon="X"
				size={CLOSE_ICON_SIZE}
				strokeWidth={ICON_STROKE_WIDTH}
			/>
		</TouchableOpacityBox>
	);

	return (
		<Box
			backgroundColor={current.container.backgroundColor}
			paddingHorizontal="s24"
			paddingTop="s8"
			width="100%"
			{...boxProps}
		>
			{showGoBack && showClose && !showProgress ? (
				<Box
					alignItems="center"
					flexDirection="row"
					justifyContent="space-between"
				>
					{goBackButton}
					{titleHeader ? (
						<Text
							color={titleColor}
							fontWeight="medium"
							preset="body_14/20"
						>
							{titleHeader}
						</Text>
					) : (
						<Box flex={1} />
					)}
					{closeButton}
				</Box>
			) : null}

			{showGoBack && !showClose ? goBackButton : null}

			{!showGoBack && (titleHeader || showClose || skip) ? (
				<Box
					alignItems="center"
					flexDirection="row"
					justifyContent="space-between"
					paddingVertical="s8"
				>
					<Box width={BACK_ICON_SIZE} />
					{titleHeader ? (
						<Text
							color={titleColor}
							fontWeight="medium"
							preset="body_14/20"
						>
							{titleHeader}
						</Text>
					) : (
						<Box flex={1} />
					)}
					{skip ? (
						<TouchableOpacityBox
							accessibilityRole="button"
							disabled={disabled}
							onPress={onSkip}
						>
							<Text
								color={skipColor}
								fontWeight="medium"
								preset="body_14/20"
							>
								{textSkip}
							</Text>
						</TouchableOpacityBox>
					) : showClose ? (
						closeButton
					) : (
						<Box width={BACK_ICON_SIZE} />
					)}
				</Box>
			) : null}

			{showProgress ? (
				<Box marginTop={showGoBack ? "s12" : undefined}>
					{titleHeader && showGoBack ? (
						<Text
							color={titleColor}
							fontWeight="medium"
							marginBottom="s8"
							preset="body_14/20"
							textAlign="center"
						>
							{titleHeader}
						</Text>
					) : null}
					<ProgressBar current={progressCurrent} total={progressTotal} />
				</Box>
			) : null}
		</Box>
	);
}
