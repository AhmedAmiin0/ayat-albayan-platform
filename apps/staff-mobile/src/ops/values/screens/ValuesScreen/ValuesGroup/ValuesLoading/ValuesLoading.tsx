import { ActivityIndicator, View } from 'react-native';
import { t, useTheme } from '@ab/mobile-kit';

/** A busy region so the screen is never blank. */
export function ValuesLoading() {
  const { color } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={t.common.loading}
      accessibilityState={{ busy: true }}
      style={{ paddingVertical: 32 }}
    >
      <ActivityIndicator color={color.lapis} />
    </View>
  );
}
