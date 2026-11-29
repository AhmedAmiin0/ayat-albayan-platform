import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../lib/i18n/i18n';
import type { AudioOutput } from '../../model/audio-output';
import { AudioButton } from './AudioButton';

const C = t.mobileRoom.controls;
const named = (label: string) => C.output.replace('{name}', label);

test.each([
  ['speaker', C.speaker],
  ['earpiece', C.earpiece],
  ['headset', C.headset],
  ['bluetooth', C.bluetooth],
] as const satisfies readonly (readonly [AudioOutput, string])[])(
  'the %s output is read out by its name',
  async (output, label) => {
    await render(<AudioButton output={output} onPress={jest.fn()} />);
    expect(screen.getByRole('button', { name: named(label) })).toBeTruthy();
  },
);

test('with no output known the phone routes by itself and the button says audio', async () => {
  await render(<AudioButton output={null} onPress={jest.fn()} />);
  expect(screen.getByRole('button', { name: named(C.audio) })).toBeTruthy();
});

test('a press steps to the next output', async () => {
  const onPress = jest.fn();
  await render(<AudioButton output="speaker" onPress={onPress} />);
  await fireEvent.press(screen.getByRole('button', { name: named(C.speaker) }));
  expect(onPress).toHaveBeenCalledTimes(1);
});
