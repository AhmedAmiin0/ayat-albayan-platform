import { View } from 'react-native';
import { space, useTheme } from '../../../../../theme';
import type { NoticeShowcaseProps } from './NoticeShowcase.types';

/**
 * A notice's states on the room's cover, in an Arabic and an LTR row, in the current scheme.
 * Nothing moves, so reduced motion changes nothing.
 */
export function NoticeShowcase({ children }: NoticeShowcaseProps) {
  const { color } = useTheme();
  return (
    <View style={{ gap: space[6], padding: space[6], backgroundColor: color.cover }}>
      {(['rtl', 'ltr'] as const).map((direction) => (
        <View key={direction} testID={`showcase-${direction}`} style={{ direction, gap: space[4] }}>
          {children}
        </View>
      ))}
    </View>
  );
}
