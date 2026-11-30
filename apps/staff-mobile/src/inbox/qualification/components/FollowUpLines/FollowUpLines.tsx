import { View } from 'react-native';
import { type, useTheme, AppText } from '@ab/mobile-kit';
import type { FollowUpLinesProps } from './FollowUpLines.types';
import { useFollowUpLines } from './use-follow-up-lines';

export function FollowUpLines(props: FollowUpLinesProps) {
  const { color } = useTheme();
  const lines = useFollowUpLines(props);
  return (
    <View
      style={{ borderStartWidth: 3, borderStartColor: color.goldSoft, paddingStart: 12, gap: 2 }}
    >
      {lines.map((line) => (
        <AppText
          key={line}
          style={{
            fontFamily: type.ui[500],
            fontSize: type.size.sm,
            lineHeight: type.lineHeight(type.size.sm),
            color: color.ink2,
          }}
        >
          {line}
        </AppText>
      ))}
    </View>
  );
}
