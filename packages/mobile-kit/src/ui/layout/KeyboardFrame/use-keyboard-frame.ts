import { use } from 'react';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import type { KeyboardFrameProps } from './KeyboardFrame.types';

export function useKeyboardFrame(props: KeyboardFrameProps) {
  const { children, style, inScreen = true, testID = 'keyboard-frame' } = props;
  // ExpoRoot provides the insets; a test without a provider gets a frame at the window's top.
  const top = use(SafeAreaInsetsContext)?.top ?? 0;
  return { children, style, inScreen, testID, top };
}
