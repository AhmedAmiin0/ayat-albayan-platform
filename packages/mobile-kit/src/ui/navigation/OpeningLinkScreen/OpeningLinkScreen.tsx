import { t } from '../../../lib/i18n/i18n';
import { type, useTheme } from '../../../theme';
import { SkeletonCard } from '../../feedback/SkeletonCard';
import { Screen } from '../../layout/Screen';
import { AppText } from '../../primitives/AppText';
import { Button } from '../../primitives/Button';
import type { OpeningLinkScreenProps } from './OpeningLinkScreen.types';

/**
 * docs/72 Part 6: a claimed link on its way, on screen only until its room or page opens: never a
 * silent placeholder, and never without a way out.
 */
export function OpeningLinkScreen({ text, onHome }: OpeningLinkScreenProps) {
  const { color } = useTheme();
  return (
    <Screen>
      <AppText
        accessibilityLiveRegion="polite"
        style={{ fontFamily: type.ui[400], fontSize: type.size.body, color: color.ink2 }}
      >
        {text}
      </AppText>
      <SkeletonCard />
      <Button variant="ghost" label={t.appLinks.home} onPress={onHome} />
    </Screen>
  );
}
