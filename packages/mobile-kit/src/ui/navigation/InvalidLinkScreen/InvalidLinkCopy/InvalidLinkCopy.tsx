import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { space, type, useTheme } from '../../../../theme';
import { AppText } from '../../../primitives/AppText';
import type { InvalidLinkCopyProps } from './InvalidLinkCopy.types';

/** The empty state's title level (docs/07 §10) over the reason's sentence. */
export function InvalidLinkCopy({ body }: InvalidLinkCopyProps) {
  const { color } = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: space[2] }}>
      <AppText
        accessibilityRole="header"
        style={{
          fontFamily: type.display,
          fontSize: type.size.h3,
          lineHeight: type.lineHeight(type.size.h3, true),
          color: color.ink,
          textAlign: 'center',
        }}
      >
        {t.appLinks.invalidTitle}
      </AppText>
      <AppText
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
