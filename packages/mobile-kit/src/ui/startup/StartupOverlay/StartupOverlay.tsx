import { Animated, StyleSheet } from 'react-native';
import { StartupScreen } from '../StartupScreen';
import type { StartupOverlayProps } from './StartupOverlay.types';
import { useStartupOverlay } from './use-startup-overlay';

/**
 * Lies over the root stack until the app is ready, then fades out over the screen already laid
 * out beneath it (no layout jump: nothing moves, the cover just clears). The staff and family
 * apps show the same cover. Inside the query provider: it reads whether the
 * persisted cache brought anything back.
 */
export function StartupOverlay({ ready, onRetry, fontsLoaded }: StartupOverlayProps) {
  const { opacity, hidden, mode } = useStartupOverlay({ ready });
  if (hidden) return null;
  return (
    <Animated.View
      pointerEvents={ready ? 'none' : 'auto'}
      style={[StyleSheet.absoluteFill, { opacity }]}
    >
      <StartupScreen mode={mode} onRetry={onRetry} fontsLoaded={fontsLoaded} />
    </Animated.View>
  );
}
