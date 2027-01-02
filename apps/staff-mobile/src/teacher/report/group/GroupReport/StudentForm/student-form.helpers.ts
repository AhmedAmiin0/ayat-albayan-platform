import type { ViewProps } from 'react-native';

/** A hidden form takes no room and no reader's focus, but keeps its state. */
export const formFrame = (shown: boolean): ViewProps => ({
  style: { gap: 12, display: shown ? 'flex' : 'none' },
  accessibilityElementsHidden: !shown,
  importantForAccessibility: shown ? 'auto' : 'no-hide-descendants',
});
