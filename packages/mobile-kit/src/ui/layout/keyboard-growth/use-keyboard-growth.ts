import { useEffect, useReducer } from 'react';
import { KeyboardEvents } from 'react-native-keyboard-controller';
import { KEYBOARD_CLOSED, nextGrowth } from './keyboard-growth';

const SEEN = ['keyboardWillShow', 'keyboardDidShow', 'keyboardDidHide'] as const;

/**
 * How much taller the open keyboard is than when it began to open. Android's keyboard can add its
 * suggestion row on the way up; the library's KeyboardAvoidingView keeps the height from the start,
 * and the row then covered the bottom of the frame.
 */
export function useKeyboardGrowth(): number {
  const [growth, seen] = useReducer(nextGrowth, KEYBOARD_CLOSED);
  useEffect(() => {
    const subs = SEEN.map((name) =>
      KeyboardEvents.addListener(name, ({ height }) => seen({ name, height })),
    );
    return () => subs.forEach((sub) => sub.remove());
  }, []);
  return growth.by;
}
