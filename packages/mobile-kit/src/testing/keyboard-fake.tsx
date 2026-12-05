import { act, fireEvent, screen } from '@testing-library/react-native';
import { DeviceEventEmitter, type LayoutRectangle } from 'react-native';
import { FAKE_KEYBOARD_EVENT } from './use-fake-keyboard';

/** Opens the keyboard with its top at `top` (window points); null closes it. */
export async function keyboardAt(top: number | null) {
  await act(async () => {
    DeviceEventEmitter.emit(FAKE_KEYBOARD_EVENT, top);
    await Promise.resolve();
  });
}

const WINDOW = { x: 0, y: 0, width: 400, height: 800 };

/** Lays a frame out; by default at the window's top, as a Modal's root in a 400 × 800 window. */
export async function laidOut(testID: string, layout: LayoutRectangle = WINDOW) {
  const frame = screen.getByTestId(testID);
  await fireEvent(frame, 'layout', { persist: () => undefined, nativeEvent: { layout } });
  return frame;
}
