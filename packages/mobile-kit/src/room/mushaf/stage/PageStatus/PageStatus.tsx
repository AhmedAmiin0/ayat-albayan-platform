import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText, Button, Notice } from '../../../../ui';
import { space, type, useTheme } from '../../../../theme';
import type { PageStatusProps } from './PageStatus.types';

/** While the page file loads, or when it could not be read. */
export function PageStatus({ failed, onRetry }: PageStatusProps) {
  const { color } = useTheme();
  if (failed) {
    return (
      <View style={{ gap: space[3], paddingVertical: space[5] }}>
        <Notice message={t.mushaf.failed} />
        <Button label={t.mushaf.retry} variant="secondary" onPress={onRetry} />
      </View>
    );
  }
  return (
    <AppText
      accessibilityLiveRegion="polite"
      style={{
        textAlign: 'center',
        paddingVertical: space[5],
        color: color.ink2,
        fontSize: type.size.sm,
      }}
    >
      {t.mushaf.loading}
    </AppText>
  );
}
