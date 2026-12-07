import { Box } from "@components/Box";
import { SkeletonBlock, SkeletonGroup } from "@components/SkeletonBlock";
import { theme } from "@theme/theme";

function SettingsSectionSkeleton({ rows = 2 }: { rows?: number }) {
	return (
		<Box gap="s8">
			<SkeletonBlock height={12} width={72} />
			<Box
				backgroundColor="surface"
				borderColor="border"
				borderRadius="s16"
				borderWidth={1}
				overflow="hidden"
				padding="s16"
				gap="s14"
			>
				{Array.from({ length: rows }).map((_, index) => (
					<Box gap="s8" key={`row-${index}`}>
						{index > 0 ? (
							<Box backgroundColor="border" height={1} width="100%" />
						) : null}
						<Box gap="s6">
							<SkeletonBlock height={10} width={88} />
							<SkeletonBlock height={14} width="62%" />
						</Box>
					</Box>
				))}
			</Box>
		</Box>
	);
}

function CategoriesCardSkeleton() {
	return (
		<Box
			backgroundColor="surface"
			borderColor="border"
			borderRadius="s16"
			borderWidth={1}
			gap="s12"
			overflow="hidden"
			padding="s16"
		>
			<Box
				alignItems="center"
				flexDirection="row"
				justifyContent="space-between"
			>
				<SkeletonBlock height={14} width={100} />
				<SkeletonBlock height={14} width={56} />
			</Box>

			<SkeletonBlock height={10} width={64} />

			<Box flexDirection="row" flexWrap="wrap" gap="s8">
				<SkeletonBlock borderRadius={50} height={32} width={112} />
				<SkeletonBlock borderRadius={50} height={32} width={96} />
				<SkeletonBlock borderRadius={50} height={32} width={88} />
				<SkeletonBlock borderRadius={50} height={32} width={104} />
				<SkeletonBlock borderRadius={50} height={32} width={92} />
				<SkeletonBlock borderRadius={50} height={32} width={100} />
				<SkeletonBlock borderRadius={50} height={32} width={84} />
				<SkeletonBlock borderRadius={50} height={32} width={108} />
			</Box>
		</Box>
	);
}

export function UserHeaderSkeleton() {
	return (
		<SkeletonGroup>
			<Box alignItems="center" gap="s8" width="100%">
				<SkeletonBlock
					borderRadius={theme.borderRadii.s50}
					color="whiteSubtle"
					height={theme.spacing.s64}
					width={theme.spacing.s64}
				/>
				<SkeletonBlock color="whiteSubtle" height={14} width={220} />
			</Box>
		</SkeletonGroup>
	);
}

export function UserScreenSkeleton() {
	return (
		<SkeletonGroup>
			<Box gap="s20">
				<SettingsSectionSkeleton rows={2} />
				<SettingsSectionSkeleton rows={2} />
				<CategoriesCardSkeleton />
				<SettingsSectionSkeleton rows={2} />
			</Box>
		</SkeletonGroup>
	);
}
