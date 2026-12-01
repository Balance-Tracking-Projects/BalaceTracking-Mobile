import {
	TouchableOpacityBox,
	TouchableOpacityBoxProps,
} from "@components/Box";
import { Icon } from "@components/Icon";
import { Text, TextProps } from "@components/Text";
import { theme, ThemeColors } from "@theme/theme";

const BORDER_WIDTH = 1;
const ACTIVE_OPACITY = 0.85;
const ICON_SIZE = theme.spacing.s20;
const ICON_STROKE_WIDTH = 2;
const BUTTON_HEIGHT = theme.spacing.s56;

type ButtonPreset = "default" | "outline";
type ButtonVariant = "default" | "secondary" | "createAccount";

type ButtonStyle = {
	backgroundColor: ThemeColors;
	borderColor: ThemeColors;
	textColor: ThemeColors;
};

type ButtonProps = Omit<TouchableOpacityBoxProps, "onPress"> & {
	onPress?: TouchableOpacityBoxProps["onPress"];
	title: string;
	preset?: ButtonPreset;
	variant?: ButtonVariant;
	disabled?: boolean;
	showRightIcon?: boolean;
	textPreset?: TextProps["preset"];
};

const BUTTON_STYLES: Record<
	ButtonPreset,
	Record<ButtonVariant, ButtonStyle>
> = {
	default: {
		default: {
			backgroundColor: "primary",
			borderColor: "primary",
			textColor: "white",
		},
		secondary: {
			backgroundColor: "whiteSubtle",
			borderColor: "secondary",
			textColor: "secondary",
		},
		createAccount: {
			backgroundColor: "whiteSubtle",
			borderColor: "secondary",
			textColor: "secondary",
		},
	},
	outline: {
		default: {
			backgroundColor: "transparent",
			borderColor: "primary",
			textColor: "primary",
		},
		secondary: {
			backgroundColor: "transparent",
			borderColor: "secondary",
			textColor: "secondary",
		},
		createAccount: {
			backgroundColor: "transparent",
			borderColor: "secondary",
			textColor: "secondary",
		},
	},
};

const DISABLED_BUTTON_STYLES: Record<ButtonPreset, ButtonStyle> = {
	default: {
		backgroundColor: "primaryMuted",
		borderColor: "primaryMuted",
		textColor: "white",
	},
	outline: {
		backgroundColor: "transparent",
		borderColor: "primaryMuted",
		textColor: "primaryMuted",
	},
};

export function Button({
	disabled = false,
	onPress,
	preset = "default",
	showRightIcon = false,
	textPreset = "button_16/24",
	title,
	variant = "default",
	...buttonProps
}: ButtonProps) {
	const buttonStyle =
		disabled && variant === "default"
			? DISABLED_BUTTON_STYLES[preset]
			: BUTTON_STYLES[preset][variant];

	return (
		<TouchableOpacityBox
			accessibilityRole="button"
			accessibilityState={{ disabled }}
			activeOpacity={ACTIVE_OPACITY}
			alignItems="center"
			backgroundColor={buttonStyle.backgroundColor}
			borderColor={buttonStyle.borderColor}
			borderRadius="s16"
			borderWidth={BORDER_WIDTH}
			disabled={disabled}
			flexDirection="row"
			gap="s10"
			height={BUTTON_HEIGHT}
			justifyContent="center"
			onPress={onPress}
			width="100%"
			{...buttonProps}
		>
			<Text
				color={buttonStyle.textColor}
				fontWeight="bold"
				preset={textPreset}
			>
				{title}
			</Text>
			{showRightIcon ? (
				<Icon
					color={buttonStyle.textColor}
					icon="ArrowRight"
					size={ICON_SIZE}
					strokeWidth={ICON_STROKE_WIDTH}
				/>
			) : null}
		</TouchableOpacityBox>
	);
}
