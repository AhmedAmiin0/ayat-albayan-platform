import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { KeyboardEvents } from 'react-native-keyboard-controller';
import { keyboardAt, laidOut } from '../../../testing/keyboard-fake';
import { KeyboardFrame } from '../KeyboardFrame';
import { KEYBOARD_CLOSED, nextGrowth } from './keyboard-growth';
import type { KeyboardSeen } from './keyboard-growth.types';

const starts = (height: number): KeyboardSeen => ({ name: 'keyboardWillShow', height });
const ends = (height: number): KeyboardSeen => ({ name: 'keyboardDidShow', height });
const CLOSES: KeyboardSeen = { name: 'keyboardDidHide', height: 0 };

test.each([
  ['opens at its full height', [starts(300), ends(300)], 0],
  ['adds its suggestion row on the way up', [starts(300), ends(350)], 50],
  ['ends lower than it began', [starts(300), ends(260)], -40],
  ['repeats that height for a new field', [starts(300), ends(350), starts(300), ends(300)], 50],
  ['is resized later, which the library follows', [starts(300), ends(350), starts(350)], 0],
  ['closes', [starts(300), ends(350), CLOSES], 0],
  ['was open before the frame', [ends(350)], 0],
])('the keyboard %s', (_, events, by) => {
  expect(events.reduce(nextGrowth, KEYBOARD_CLOSED).by).toBe(by);
});

const REST = {
  duration: 0,
  timestamp: 0,
  target: 1,
  type: 'default',
  appearance: 'light',
} as const;

async function hear({ name, height }: KeyboardSeen) {
  const heard = jest.mocked(KeyboardEvents.addListener).mock.calls;
  await act(async () => {
    heard.filter(([to]) => to === name).forEach(([, listener]) => listener({ ...REST, height }));
    await Promise.resolve();
  });
}

test('the frame clears a keyboard that grew while it opened', async () => {
  jest.mocked(KeyboardEvents.addListener).mockClear();
  await render(
    <KeyboardFrame inScreen={false}>
      <Text>composer</Text>
    </KeyboardFrame>,
  );
  const frame = await laidOut('keyboard-frame');
  await hear(starts(300));
  // The library stays with the top the keyboard had at the start: 800 − 300.
  await keyboardAt(500);
  expect(frame).toHaveStyle({ paddingBottom: 300 });
  await hear(ends(350));
  expect(screen.getByTestId('keyboard-frame')).toHaveStyle({ paddingBottom: 350 });
  await keyboardAt(null);
});
