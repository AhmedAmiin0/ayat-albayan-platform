import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { space, type, useTheme } from '../../../../theme';
import { AppText } from '../../../primitives/AppText';
import { EmptyTitle } from '../../../feedback/EmptyState';
import type { InvalidLinkCopyProps } from './InvalidLinkCopy.types';

/**
 * The empty state's title level (docs/07 §10) over the reason's sentence, which often replaces
 * «opening…» on screen, so it is a live region (announced on iOS: use-invalid-link-screen.ts).
 */
export function InvalidLinkCopy({ body }: InvalidLinkCopyProps) {
  const { color } = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: space[2] }}>
      <EmptyTitle>{t.appLinks.invalidTitle}</EmptyTitle>
      <AppText
        accessibilityLiveRegion="polite"
        style={{
          fontFamily: type.ui[400],
          fontSize: type.size.body,
          lineHeight: type.lineHeight(type.size.body),
          color: color.ink2,
          textAlign: 'center',
        }}
      >
        {body}
      </AppText>
    </View>
  );
}
