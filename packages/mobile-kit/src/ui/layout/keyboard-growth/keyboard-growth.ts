import type { KeyboardGrowth, KeyboardSeen } from './keyboard-growth.types';

export const KEYBOARD_CLOSED: KeyboardGrowth = { start: 0, by: 0 };

// A change of field repeats the height the keyboard opened with, so the same height as before says
// nothing about its size now.
const NEXT: Readonly<
  Record<KeyboardSeen['name'], (now: KeyboardGrowth, height: number) => KeyboardGrowth>
> = {
  keyboardWillShow: (now, height) => (height === now.start ? now : { start: height, by: 0 }),
  keyboardDidShow: (now, height) =>
    now.start === 0 || height === now.start ? now : { ...now, by: height - now.start },
  keyboardDidHide: () => KEYBOARD_CLOSED,
};

export const nextGrowth = (now: KeyboardGrowth, seen: KeyboardSeen): KeyboardGrowth =>
  NEXT[seen.name](now, seen.height);
