import { Box } from "@components/Box";
import { SkeletonBlock, SkeletonGroup } from "@components/SkeletonBlock";
import { Text } from "@components/Text";
import { theme } from "@theme/theme";

const BUDGET_BAR_HEIGHT = theme.spacing.s8;
const AVATAR_SIZE = theme.spacing.s36;
const CHART_SIZE = 144;

function TotalCardSkeleton() {
	return (
		<Box
			backgroundColor="midnight"
			borderRadius="s20"
			gap="s14"
			marginBottom="s16"
			padding="s20"
		>
			<Text color="whiteMuted" fontWeight="semibold" preset="body_12/14">
				TOTAL GASTO
			</Text>
			<SkeletonBlock color="whiteSubtle" height={32} width="58%" />
			<Box gap="s8">
				<Box
					alignItems="center"
					flexDirection="row"
					justifyContent="space-between"
				>
					<SkeletonBlock color="whiteSubtle" height={12} width={110} />
					<SkeletonBlock color="whiteSubtle" height={12} width={36} />
				</Box>
				<Box
					backgroundColor="navy"
					borderRadius="s8"
					height={BUDGET_BAR_HEIGHT}
					overflow="hidden"
					width="100%"
				>
					<SkeletonBlock
						borderRadius={theme.borderRadii.s8}
						color="whiteSubtle"
						height={BUDGET_BAR_HEIGHT}
						width="40%"
					/>
				</Box>
				<SkeletonBlock color="whiteSubtle" height={12} width={140} />
			</Box>
		</Box>
	);
}

function CategoryCardSkeleton() {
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
				marginBottom="s16"
			>
				<SkeletonBlock height={14} width={110} />
				<Box flexDirection="row" gap="s8">
					<SkeletonBlock borderRadius={50} height={28} width={28} />
					<SkeletonBlock borderRadius={50} height={28} width={28} />
					<SkeletonBlock borderRadius={50} height={28} width={28} />
				</Box>
			</Box>

			<Box alignItems="center" flexDirection="row" gap="s16">
				<SkeletonBlock
					borderRadius={CHART_SIZE / 2}
					height={CHART_SIZE}
					width={CHART_SIZE}
				/>
				<Box flex={1} gap="s12">
					{[72, 64, 58, 52, 46].map((widthPercent, index) => (
						<Box
							alignItems="center"
							flexDirection="row"
							justifyContent="space-between"
							key={`cat-skel-${index}`}
						>
							<Box alignItems="center" flexDirection="row" flex={1} gap="s8">
								<SkeletonBlock borderRadius={50} height={10} width={10} />
								<SkeletonBlock
									height={12}
									width={`${widthPercent}%` as `${number}%`}
								/>
							</Box>
							<SkeletonBlock height={12} width={64} />
						</Box>
					))}
				</Box>
			</Box>
		</Box>
	);
}

export function EntryRowSkeleton() {
	return (
		<Box
			alignItems="center"
			backgroundColor="surface"
			borderRadius="s16"
			flexDirection="row"
			gap="s10"
			paddingHorizontal="s12"
			paddingVertical="s10"
			style={{
				borderColor: theme.colors.border,
				borderWidth: 1,
			}}
		>
			<SkeletonBlock
				borderRadius={AVATAR_SIZE / 2}
				height={AVATAR_SIZE}
				width={AVATAR_SIZE}
			/>
			<Box flex={1} gap="s6">
				<SkeletonBlock height={14} width="48%" />
				<SkeletonBlock height={12} width="62%" />
			</Box>
			<Box alignItems="flex-end" gap="s6">
				<SkeletonBlock height={14} width={72} />
				<SkeletonBlock height={12} width={16} />
			</Box>
		</Box>
	);
}

function EntriesSkeleton() {
	return (
		<Box gap="s10" marginBottom="s16">
			<Box
				alignItems="center"
				flexDirection="row"
				justifyContent="space-between"
				paddingHorizontal="s4"
			>
				<SkeletonBlock height={14} width={110} />
				<Box flexDirection="row" gap="s8">
					<SkeletonBlock borderRadius={50} height={28} width={28} />
					<SkeletonBlock borderRadius={50} height={28} width={28} />
					<SkeletonBlock borderRadius={50} height={28} width={78} />
				</Box>
			</Box>

			<Box gap="s6">
				<Box paddingHorizontal="s4">
					<SkeletonBlock height={12} width={96} />
				</Box>
				{Array.from({ length: 4 }).map((_, index) => (
					<EntryRowSkeleton key={`entry-skel-${index}`} />
				))}
			</Box>
		</Box>
	);
}

export function GastosSessionSkeleton() {
	return (
		<SkeletonGroup>
			<Box>
				<TotalCardSkeleton />
				<CategoryCardSkeleton />
				<EntriesSkeleton />
			</Box>
		</SkeletonGroup>
	);
}
