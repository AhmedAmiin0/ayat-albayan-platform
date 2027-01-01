import { View } from 'react-native';
import { AppText, NuqtaGlyph, space, type, useTheme } from '@ab/mobile-kit';
import type { RuleLinesProps } from './RuleLines.types';

/** What an answer changes, one line for each thing; the mark stands beside a line's first row. */
export function RuleLines({ lines }: RuleLinesProps) {
  const { color } = useTheme();
  const height = type.lineHeight(type.size.sm);
  const text = { fontFamily: type.ui[500], fontSize: type.size.sm, color: color.ink2 };
  if (lines.length === 0) return null;
  return (
    <View testID="rule-lines" style={{ gap: space[2] }}>
      {lines.map((line) => (
        <View key={line} style={{ flexDirection: 'row', gap: space[2] }}>
          <View style={{ height, justifyContent: 'center' }}>
            <NuqtaGlyph shape="fill" color={color.lapis} />
          </View>
          <AppText style={{ ...text, flex: 1, lineHeight: height }}>{line}</AppText>
        </View>
      ))}
    </View>
  );
}
