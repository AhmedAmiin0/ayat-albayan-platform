import { View } from 'react-native';
import { type, useTheme } from '../../../theme';
import { AppText } from '../../primitives/AppText';
import type { WarnLineProps } from './WarnLine.types';

/** A caution under a choice (a hamish line: gold-soft rule, act ink); not an error. */
export function WarnLine({ message, title = false }: WarnLineProps) {
  const { color } = useTheme();
  const size = title ? type.size.lg : type.size.xs;
  return (
    <View style={{ borderStartWidth: 3, borderStartColor: color.goldSoft, paddingStart: 10 }}>
      <AppText
        accessibilityRole={title ? 'alert' : 'text'}
        accessibilityLiveRegion={title ? 'polite' : 'none'}
        accessibilityLabel={message}
        style={{
          fontFamily: type.ui[600],
          fontSize: size,
          lineHeight: type.lineHeight(size),
          color: color.act,
        }}
      >
        {message}
      </AppText>
    </View>
  );
}
