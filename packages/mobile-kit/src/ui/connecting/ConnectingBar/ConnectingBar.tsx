import { Animated, View } from 'react-native';
import { connectivity } from '../../../lib/connectivity/connectivity';
import { BarCard } from '../BarCard';
import type { ConnectingBarProps } from './ConnectingBar.types';
import { useConnectingBar } from './use-connecting-bar';

/**
 * The reconnecting bar: a card that grows in under a screen's header (or under the top safe area)
 * and pushes the content down, never covering it. It measures its card and animates to that height,
 * so the hint's second line and large OS text sizes never clip.
 */
export function ConnectingBar({
  store = connectivity,
  inset = 0,
  background,
  gutter = 0,
}: ConnectingBarProps) {
  const { shown, still, height, opacity, setContent } = useConnectingBar(store);
  if (shown === null) return null;
  return (
    <View testID="connecting-bar-frame" style={{ paddingTop: inset, backgroundColor: background }}>
      <Animated.View testID="connecting-bar-reveal" style={{ height, overflow: 'hidden' }}>
        <Animated.View
          testID="connecting-bar-measure"
          style={{ opacity }}
          onLayout={(e) => setContent(Math.ceil(e.nativeEvent.layout.height))}
        >
          <BarCard phase={shown} still={still} gutter={gutter} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}
