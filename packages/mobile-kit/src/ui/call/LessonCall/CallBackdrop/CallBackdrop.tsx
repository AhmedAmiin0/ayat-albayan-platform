import { View } from 'react-native';
import { ArcadeArt } from '../lesson-call-icons';
import type { CallBackdropProps } from './CallBackdrop.types';

/** The faint arcade of arches along the foot of the screen. Decorative. */
export function CallBackdrop({ c }: CallBackdropProps) {
  return (
    <View
      testID="call-backdrop"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, pointerEvents: 'none' }}
    >
      <View style={{ position: 'absolute', start: 0, end: 0, bottom: 0 }}>
        <ArcadeArt color={c.arcade} />
      </View>
    </View>
  );
}
