import { ScrollView } from "react-native";

import { Box, TouchableOpacityBox } from "@components/Box";
import { Text } from "@components/Text";

type EmailDomainSuggestionsProps = {
	suggestions: string[];
	onSelect: (domain: string) => void;
};

export function EmailDomainSuggestions({
	suggestions,
	onSelect,
}: EmailDomainSuggestionsProps) {
	if (suggestions.length === 0) {
		return null;
	}

	return (
		<Box marginTop="s12">
			<ScrollView
				horizontal
				keyboardShouldPersistTaps="handled"
				showsHorizontalScrollIndicator={false}
			>
				<Box flexDirection="row" gap="s8">
					{suggestions.map((domain) => (
						<TouchableOpacityBox
							accessibilityLabel={`Usar @${domain}`}
							accessibilityRole="button"
							backgroundColor="surfaceMuted"
							borderColor="border"
							borderRadius="s12"
							borderWidth={1}
							key={domain}
							onPress={() => onSelect(domain)}
							paddingHorizontal="s12"
							paddingVertical="s8"
						>
							<Text
								color="textPrimary"
								fontWeight="medium"
								preset="body_12/16"
							>
								@{domain}
							</Text>
						</TouchableOpacityBox>
					))}
				</Box>
			</ScrollView>
		</Box>
	);
}
