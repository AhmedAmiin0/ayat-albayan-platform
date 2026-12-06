import type { Animated } from 'react-native';
import type { StartupMode } from '../startup-mode';

export interface StartupOverlayProps {
  /** Fonts, language and the session gate are settled: the real screen is mounted underneath. */
  ready: boolean;
  onRetry: () => void;
  fontsLoaded: boolean;
}

export interface StartupOverlayView {
  opacity: Animated.Value;
  /** The cover has faded out over a ready app. */
  hidden: boolean;
  mode: StartupMode;
}
