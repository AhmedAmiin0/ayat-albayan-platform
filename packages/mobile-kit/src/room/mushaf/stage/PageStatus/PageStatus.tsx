import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText, Button, Notice } from '../../../../ui';
import { space, type, useTheme } from '../../../../theme';
import type { PageStatusProps } from './PageStatus.types';

/** While the page file and the font load, or when one of them could not be read. */
export function PageStatus({ problem }: PageStatusProps) {
  const { color } = useTheme();
  if (problem) {
    return (
      <View style={{ gap: space[3], paddingVertical: space[5] }}>
        <Notice message={problem.message} />
        <Button label={t.mushaf.retry} variant="secondary" onPress={problem.retry} />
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
