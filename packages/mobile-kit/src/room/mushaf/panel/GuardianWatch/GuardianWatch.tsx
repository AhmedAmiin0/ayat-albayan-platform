import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText, raisedCard } from '../../../../ui';
import { shape, space, type, useTheme } from '../../../../theme';
import type { GuardianWatchProps } from './GuardianWatch.types';
import { useGuardianWatch } from './use-guardian-watch';

/** Watch only: the latest mark the teacher set, said politely, and where the marks go next. */
export function GuardianWatch(props: GuardianWatchProps) {
  const { color } = useTheme();
  const w = useGuardianWatch(props);
  if (!w.shown) return null;
  return (
    <View
      style={{ gap: space[2], padding: space[4], ...raisedCard(color, shape.radius.lg) }}
    >
      <AppText
        testID="mushaf-watch-status"
        accessibilityLiveRegion="polite"
        style={{ fontSize: type.size.sm, fontFamily: type.ui[600], color: color.ink }}
      >
        {w.line}
      </AppText>
      <AppText style={{ fontSize: type.size.xs, color: color.ink2 }}>{t.mushaf.watch.note}</AppText>
    </View>
  );
}
