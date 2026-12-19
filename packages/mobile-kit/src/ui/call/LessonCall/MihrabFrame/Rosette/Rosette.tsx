import { Animated } from 'react-native';
import { RosetteArt } from '../../mihrab-icons';
import type { RosetteProps } from './Rosette.types';
import { useRosette } from './use-rosette';

/** The eight-point rosette behind the avatar, centred on it. Decorative. */
export function Rosette({ color, still }: RosetteProps) {
  const { rotate, place } = useRosette({ still });
  return (
    <Animated.View
      testID="call-rosette"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: 'absolute',
        ...place,
        transform: [{ rotate }],
      }}
    >
      <RosetteArt color={color} />
    </Animated.View>
  );
}
