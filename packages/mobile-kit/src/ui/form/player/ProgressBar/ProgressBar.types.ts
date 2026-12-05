import type {
  AccessibilityActionEvent, AccessibilityActionInfo, GestureResponderEvent, LayoutChangeEvent,
  TextStyle, ViewStyle,
} from 'react-native';

export interface ProgressBarProps {
  /** Seconds played. */
  position: number;
  /** The whole length in seconds; 0 while unknown. */
  duration: number;
  seek: (position: number) => void;
}

export interface ProgressBarView {
  at: string;
  total: string;
  spoken: string;
  actions: readonly AccessibilityActionInfo[];
  onAction: (e: AccessibilityActionEvent) => void;
  onLayout: (e: LayoutChangeEvent) => void;
  claim: () => boolean;
  touch: (e: GestureResponderEvent) => void;
  hit: ViewStyle;
  track: ViewStyle;
  fill: ViewStyle;
  clock: TextStyle;
}
