import { Box } from "@components/Box";
import { Button } from "@components/Button";
import { Icon } from "@components/Icon";
import { Text } from "@components/Text";
import { theme } from "@theme/theme";

export type DeviceSwapStatus =
	| "idle"
	| "unauthorized"
	| "requesting"
	| "requested"
	| "alreadyAuthorized";

type DeviceSwapBannerProps = {
	status: DeviceSwapStatus;
	feedbackMessage?: string;
	errorMessage?: string;
	onRequestSwap: () => void;
};

const ICON_SIZE = 18;
const ICON_STROKE_WIDTH = 2;

export function DeviceSwapBanner({
	status,
	feedbackMessage,
	errorMessage,
	onRequestSwap,
}: DeviceSwapBannerProps) {
	if (status === "idle") {
		return null;
	}

	if (status === "requested") {
		return (
			<Box
				backgroundColor="surfaceMuted"
				borderColor="success"
				borderRadius="s14"
				borderWidth={1}
				gap="s8"
				padding="s14"
			>
				<Box alignItems="center" flexDirection="row" gap="s8">
					<Icon
						color="success"
						icon="Check"
						size={ICON_SIZE}
						strokeWidth={ICON_STROKE_WIDTH}
					/>
					<Text color="textPrimary" fontWeight="bold" preset="body_14/20">
						Solicitação enviada
					</Text>
				</Box>
				<Text color="textPrimary" fontWeight="regular" preset="body_12/16">
					{feedbackMessage}
				</Text>
			</Box>
		);
	}

	if (status === "alreadyAuthorized") {
		return (
			<Box
				backgroundColor="surfaceMuted"
				borderColor="primary"
				borderRadius="s14"
				borderWidth={1}
				gap="s8"
				padding="s14"
			>
				<Box alignItems="center" flexDirection="row" gap="s8">
					<Icon
						color="primary"
						icon="Check"
						size={ICON_SIZE}
						strokeWidth={ICON_STROKE_WIDTH}
					/>
					<Text color="textPrimary" fontWeight="bold" preset="body_14/20">
						Dispositivo já autorizado
					</Text>
				</Box>
				<Text color="textPrimary" fontWeight="regular" preset="body_12/16">
					{feedbackMessage}
				</Text>
			</Box>
		);
	}

	const isRequesting = status === "requesting";

	return (
		<Box
			backgroundColor="surfaceMuted"
			borderColor="error"
			borderRadius="s14"
			borderWidth={1}
			gap="s10"
			padding="s14"
		>
			<Box alignItems="center" flexDirection="row" gap="s8">
				<Icon
					color="error"
					icon="Smartphone"
					size={ICON_SIZE}
					strokeWidth={ICON_STROKE_WIDTH}
				/>
				<Text color="textPrimary" fontWeight="bold" preset="body_14/20">
					Dispositivo não autorizado
				</Text>
			</Box>
			<Text color="textSecondary" fontWeight="regular" preset="body_12/16">
				Este dispositivo não está autorizado a acessar esta conta. Solicite a
				troca de dispositivo para liberar o acesso.
			</Text>
			{errorMessage ? (
				<Text color="error" fontWeight="medium" preset="body_12/16">
					{errorMessage}
				</Text>
			) : null}
			<Button
				disabled={isRequesting}
				height={theme.spacing.s48}
				onPress={onRequestSwap}
				textPreset="body_14/20"
				title={isRequesting ? "Solicitando..." : "Solicitar troca de dispositivo"}
			/>
		</Box>
	);
}
