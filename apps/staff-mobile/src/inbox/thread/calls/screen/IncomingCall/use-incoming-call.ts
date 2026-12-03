import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** The screen's padding, clear of the notch and the home bar. */
export function useIncomingCall() {
  const insets = useSafeAreaInsets();
  return { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 40 };
}
