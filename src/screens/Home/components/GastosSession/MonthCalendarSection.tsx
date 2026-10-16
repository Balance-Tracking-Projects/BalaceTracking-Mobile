import { useMemo, useState } from "react";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Icon } from "@components/Icon";
import { Text } from "@components/Text";
import type { MonthlyCostItem } from "@domain/chat";
import { theme } from "@theme/theme";

const ACTION_SIZE = theme.spacing.s28;
const ACTION_ICON_SIZE = theme.spacing.s14;
const ICON_STROKE_WIDTH = 2;
const WEEKDAYS = ["D", "S", "T", "Q", "Q", "S", "S"];

type MonthCalendarSectionProps = {
	month: number;
	year: number;
	items: MonthlyCostItem[];
	selectedDay: number | null;
	onSelectDay: (day: number | null) => void;
};

function dayFromDate(value?: string): number | null {
	if (!value) {
		return null;
	}

	const date = new Date(value);
	if (Number.isNaN(date.getTime())) {
		return null;
	}

	return date.getDate();
}

export function MonthCalendarSection({
	month,
	year,
	items,
	selectedDay,
	onSelectDay,
}: MonthCalendarSectionProps) {
	const [isHidden, setIsHidden] = useState(false);
	const daysInMonth = new Date(year, month, 0).getDate();
	const leadingEmpty = new Date(year, month - 1, 1).getDay();

	const daysWithEntries = useMemo(() => {
		const days = new Set<number>();

		for (const item of items) {
			const day = dayFromDate(item.spentDate ?? item.createdDate);
			if (day) {
				days.add(day);
			}
		}

		return days;
	}, [items]);

	const cells = [
		...Array.from({ length: leadingEmpty }, () => null),
		...Array.from({ length: daysInMonth }, (_, index) => index + 1),
	];

	return (
		<Box
			backgroundColor="surface"
			borderRadius="s20"
			marginBottom="s16"
			padding="s16"
			style={{
				borderColor: theme.colors.border,
				borderWidth: 1,
			}}
		>
			<Box
				alignItems="center"
				flexDirection="row"
				justifyContent="space-between"
				marginBottom={isHidden ? "s0" : "s16"}
			>
				<Text color="textPrimary" fontWeight="bold" preset="body_12/14">
					CALENDÁRIO
				</Text>
				<TouchableOpacityBox
					accessibilityLabel={isHidden ? "Mostrar calendário" : "Ocultar calendário"}
					accessibilityRole="button"
					alignItems="center"
					backgroundColor="surfaceMuted"
					borderRadius="s50"
					height={ACTION_SIZE}
					justifyContent="center"
					onPress={() => setIsHidden((current) => !current)}
					width={ACTION_SIZE}
				>
					<Icon
						color="textSecondary"
						icon={isHidden ? "Eye" : "EyeOff"}
						size={ACTION_ICON_SIZE}
						strokeWidth={ICON_STROKE_WIDTH}
					/>
				</TouchableOpacityBox>
			</Box>

			{isHidden ? null : (
				<Box gap="s12">
					<Box flexDirection="row">
						{WEEKDAYS.map((label, index) => (
							<Box alignItems="center" flex={1} key={`${label}-${index}`}>
								<Text
									color="textSecondary"
									fontWeight="medium"
									preset="body_12/14"
								>
									{label}
								</Text>
							</Box>
						))}
					</Box>

					<Box flexDirection="row" flexWrap="wrap">
						{cells.map((day, index) => {
							const isSelected = day !== null && day === selectedDay;
							const hasEntry = day !== null && daysWithEntries.has(day);

							return (
								<TouchableOpacityBox
									accessibilityRole={day ? "button" : undefined}
									alignItems="center"
									disabled={day === null}
									justifyContent="center"
									key={`day-${index}`}
									onPress={() => {
										if (day === null) {
											return;
										}

										onSelectDay(isSelected ? null : day);
									}}
									paddingVertical="s6"
									style={{ width: `${100 / 7}%` }}
								>
									<Box
										alignItems="center"
										borderRadius="s50"
										height={theme.spacing.s28}
										justifyContent="center"
										style={{
											backgroundColor: isSelected
												? theme.colors.success
												: "transparent",
										}}
										width={theme.spacing.s28}
									>
										<Text
											color={isSelected ? "white" : "textPrimary"}
											fontWeight={isSelected ? "bold" : "medium"}
											preset="body_12/14"
										>
											{day ?? ""}
										</Text>
									</Box>
									<Box
										borderRadius="s50"
										height={theme.spacing.s4}
										marginTop="s2"
										style={{
											backgroundColor: hasEntry
												? theme.colors.success
												: "transparent",
										}}
										width={theme.spacing.s4}
									/>
								</TouchableOpacityBox>
							);
						})}
					</Box>

					<Box alignItems="center" flexDirection="row" gap="s8">
						<Box
							borderRadius="s50"
							height={theme.spacing.s8}
							style={{ backgroundColor: theme.colors.success }}
							width={theme.spacing.s8}
						/>
						<Text color="textSecondary" fontWeight="regular" preset="body_12/14">
							Saída registrada
						</Text>
					</Box>
				</Box>
			)}
		</Box>
	);
}
