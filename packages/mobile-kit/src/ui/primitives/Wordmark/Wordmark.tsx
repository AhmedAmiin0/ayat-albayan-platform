import { View } from 'react-native';
import { type } from '../../../theme';
import { AppText } from '../AppText';
import { WORDMARK_SUBTITLE, WORDMARK_TITLE } from './wordmark.styles';
import type { WordmarkProps } from './Wordmark.types';

/**
 * The app's name as a lockup: the Latin wordmark in the platform's bold face (Noto Sans Arabic has
 * no Latin letters) over the Arabic name. One header for screen readers. Startup cover and sign-in.
 */
export function Wordmark({ title, subtitle, color, fontsLoaded = true }: WordmarkProps) {
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={`${title}، ${subtitle}`}
      style={{ alignItems: 'center' }}
    >
      <AppText style={{ ...WORDMARK_TITLE, fontWeight: '700', color, textAlign: 'center' }}>
        {title}
      </AppText>
      <AppText
        style={{
          marginTop: 2,
          fontFamily: fontsLoaded ? type.display : undefined,
          fontSize: WORDMARK_SUBTITLE,
          lineHeight: type.lineHeight(WORDMARK_SUBTITLE, true),
          color,
          opacity: 0.86,
          textAlign: 'center',
        }}
      >
        {subtitle}
      </AppText>
    </View>
  );
}
