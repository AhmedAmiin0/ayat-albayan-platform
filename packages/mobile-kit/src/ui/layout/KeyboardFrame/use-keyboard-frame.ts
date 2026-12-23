import { use } from 'react';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { useKeyboardGrowth } from '../keyboard-growth';
import { keyboardAvoidProps } from './keyboard-avoid';

export function useKeyboardFrame(inScreen: boolean) {
  // ExpoRoot provides the insets; a test without a provider gets a frame at the window's top.
  const top = use(SafeAreaInsetsContext)?.top ?? 0;
  return keyboardAvoidProps((inScreen ? top : 0) + useKeyboardGrowth());
}
