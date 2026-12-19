import { Animated } from 'react-native';
import { LanternArt, LanternGlowArt } from '../../mihrab-icons';
import type { LanternProps } from './Lantern.types';
import { useLantern } from './use-lantern';

/** The lantern hanging from the arch's apex, pivoting at the top of its chain. Decorative. */
export function Lantern({ c, still }: LanternProps) {
  const { box, rotate, glowOpacity } = useLantern({ still });
  return (
    <Animated.View
      testID="call-lantern"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: 'absolute',
        top: box.top,
        start: box.left,
        width: box.width,
        height: box.height,
        transformOrigin: 'top',
        transform: [{ rotate }],
      }}
    >
      <Animated.View
        testID="call-lantern-glow"
        style={{ position: 'absolute', opacity: glowOpacity }}
      >
        <LanternGlowArt color={c.lanternGlow} />
      </Animated.View>
      <LanternArt c={c} />
    </Animated.View>
  );
}
