import { useWindowDimensions } from "react-native";

import { Box } from "@components/Box";
import { Icon, type IconName } from "@components/Icon";
import { Text } from "@components/Text";
import type { CostRecord } from "@domain/chat";
import { theme } from "@theme/theme";

const BUBBLE_WIDTH_RATIO = 0.78;
const CATEGORY_ICON_SIZE = theme.spacing.s40;
const CATEGORY_GLYPH_SIZE = theme.spacing.s18;
const ICON_STROKE_WIDTH = 2;

type ChatCostCardProps = {
	cost: CostRecord;
};

function formatCurrency(value: number): string {
	return new Intl.NumberFormat("pt-BR", {
		style: "currency",
		currency: "BRL",
	}).format(value);
}

function formatSpentDate(value?: string): string | undefined {
	if (!value) {
		return undefined;
	}

	const date = new Date(value);
	if (Number.isNaN(date.getTime())) {
		return undefined;
	}

	const dayMonth = new Intl.DateTimeFormat("pt-BR", {
		day: "numeric",
		month: "long",
	}).format(date);

	const time = new Intl.DateTimeFormat("pt-BR", {
		hour: "2-digit",
		minute: "2-digit",
		hour12: false,
	}).format(date);

	return `${dayMonth} • ${time}`;
}

function categoryIcon(category?: string): IconName {
	const normalized = category
		?.toLowerCase()
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "");

	switch (normalized) {
		case "alimentacao":
			return "Utensils";
		case "transporte":
			return "Car";
		case "moradia":
			return "House";
		case "lazer":
			return "Film";
		case "viagem":
			return "Plane";
		case "compras":
			return "ShoppingBag";
		case "saude":
			return "Heart";
		case "assinaturas":
			return "Repeat";
		case "educacao":
			return "BookOpen";
		case "contas":
			return "FileText";
		default:
			return "CircleDollarSign";
	}
}

export function ChatCostCard({ cost }: ChatCostCardProps) {
	const { width: windowWidth } = useWindowDimensions();
	const bubbleWidth = Math.round(windowWidth * BUBBLE_WIDTH_RATIO);
	const spentDateLabel = formatSpentDate(cost.date);
	const amountLabel = formatCurrency(cost.price);
	const iconName = categoryIcon(cost.category);

	return (
		<Box
			alignSelf="flex-start"
			backgroundColor="navy"
			borderRadius="s20"
			maxWidth="90%"
			overflow="hidden"
			paddingHorizontal="s16"
			paddingVertical="s16"
			style={{
				borderColor: "rgba(255, 255, 255, 0.12)",
				borderWidth: 1,
				width: bubbleWidth,
			}}
		>
			<Box gap="s4">
				<Text color="white" fontWeight="bold" preset="headline_24/32">
					{cost.name}
				</Text>
				<Text color="white" fontWeight="bold" preset="headline_24/32">
					{amountLabel}
				</Text>
			</Box>

			<Box
				backgroundColor="whiteSubtle"
				height={1}
				marginVertical="s14"
				opacity={0.45}
				width="100%"
			/>

			<Box alignItems="center" flexDirection="row" gap="s12">
				<Box
					alignItems="center"
					backgroundColor="surfaceMuted"
					borderRadius="s50"
					height={CATEGORY_ICON_SIZE}
					justifyContent="center"
					width={CATEGORY_ICON_SIZE}
				>
					<Icon
						color="midnight"
						icon={iconName}
						size={CATEGORY_GLYPH_SIZE}
						strokeWidth={ICON_STROKE_WIDTH}
					/>
				</Box>

				<Box flex={1} gap="s2">
					{cost.category ? (
						<Text color="white" fontWeight="semibold" preset="body_14/20">
							{cost.category}
						</Text>
					) : null}
					{spentDateLabel ? (
						<Text color="neutral__06" fontWeight="regular" preset="body_12/14">
							{spentDateLabel}
						</Text>
					) : null}
				</Box>
			</Box>
		</Box>
	);
}
