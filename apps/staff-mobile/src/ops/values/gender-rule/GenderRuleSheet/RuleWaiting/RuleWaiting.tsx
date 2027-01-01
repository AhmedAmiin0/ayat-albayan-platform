import { ActivityIndicator, View } from 'react-native';
import { ErrorState, space, t, useTheme } from '@ab/mobile-kit';
import type { RuleWaitingProps } from './RuleWaiting.types';

/** The sheet before the rule is read: busy, or what failed with a way to try again. */
export function RuleWaiting({ hasFailed, onRetry }: RuleWaitingProps) {
  const { color } = useTheme();
  if (hasFailed) return <ErrorState onRetry={onRetry} />;
  return (
    <View
      accessible
      accessibilityLabel={t.common.loading}
      accessibilityState={{ busy: true }}
      style={{ paddingVertical: space[6] }}
    >
      <ActivityIndicator color={color.lapis} />
    </View>
  );
}
