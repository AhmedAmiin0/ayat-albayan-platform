import { useIsRestoring, useQueryClient } from '@tanstack/react-query';
import { Animated, StyleSheet } from 'react-native';
import { useA11yPref } from '../primitives/use-a11y-pref';
import { hasSavedData, startupMode } from './startup-mode';
import { StartupScreen } from './StartupScreen';
import { useHandOff } from './use-hand-off';

interface StartupOverlayProps {
  /** Fonts, language and the session gate are settled: the real screen is mounted underneath. */
  ready: boolean;
  onRetry: () => void;
  fontsLoaded: boolean;
}

/**
 * Lies over the root stack until the app is ready, then fades out over the screen already laid
 * out beneath it (no layout jump: nothing moves, the cover just clears). The staff and family
 * apps show the same cover. Inside the query provider: it reads whether the
 * persisted cache brought anything back.
 */
export function StartupOverlay({ ready, onRetry, fontsLoaded }: StartupOverlayProps) {
  const client = useQueryClient();
  const restoring = useIsRestoring();
  const still = useA11yPref('reduceMotion');
  const { opacity, gone } = useHandOff(ready, still);
  if (gone && ready) return null;
  const mode = startupMode({ restoring, hasSaved: !restoring && hasSavedData(client) });
  return (
    <Animated.View
      pointerEvents={ready ? 'none' : 'auto'}
      style={[StyleSheet.absoluteFill, { opacity }]}
    >
      <StartupScreen mode={mode} onRetry={onRetry} fontsLoaded={fontsLoaded} />
    </Animated.View>
  );
}
