import { View } from 'react-native';
import { StarBandArt } from '../lesson-call-icons';
import type { CallBackdropProps } from './CallBackdrop.types';
import { SPARKLES } from './call-backdrop.helpers';
import { Sparkle } from './Sparkle';

/** The night behind the call: twinkling sparkles and the star band along the foot. Decorative. */
export function CallBackdrop({ c, still }: CallBackdropProps) {
  return (
    <View
      testID="call-backdrop"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, pointerEvents: 'none' }}
    >
      {SPARKLES.map((spot) => (
        <Sparkle key={spot.id} spot={spot} color={c.sparkle} still={still} />
      ))}
      <View style={{ position: 'absolute', start: 0, end: 0, bottom: 0 }}>
        <StarBandArt color={c.starBand} />
      </View>
    </View>
  );
}
