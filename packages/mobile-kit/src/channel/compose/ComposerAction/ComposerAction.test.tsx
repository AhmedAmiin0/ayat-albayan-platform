import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../lib/i18n/i18n';
import { ComposerAction } from './ComposerAction';

const box = (over: Partial<{ hasText: boolean; canSend: boolean }> = {}) => ({
  hasText: false,
  canSend: false,
  submit: jest.fn(),
  ...over,
});
const voice = (over: Partial<{ available: boolean; on: boolean }> = {}) => ({
  available: true,
  on: false,
  start: jest.fn(),
  stop: jest.fn(),
  ...over,
});
const send = () => screen.getByRole('button', { name: t.inbox.composer.send });

test('no text and a microphone: the press starts recording', async () => {
  const v = voice();
  await render(<ComposerAction box={box()} voice={v} />);
  await fireEvent.press(screen.getByRole('button', { name: t.studentChannel.media.record }));
  expect(v.start).toHaveBeenCalledTimes(1);
  expect(screen.getByTestId('mic-circle')).toBeTruthy();
});

test('text that can be sent: the press submits it', async () => {
  const b = box({ hasText: true, canSend: true });
  await render(<ComposerAction box={b} voice={voice()} />);
  await fireEvent.press(send());
  expect(b.submit).toHaveBeenCalledTimes(1);
});

test('no microphone and nothing to send: the send button is disabled', async () => {
  await render(<ComposerAction box={box()} voice={voice({ available: false })} />);
  expect(send().props.accessibilityState).toMatchObject({ disabled: true });
});

test('while recording: the press stops and sends the recording', async () => {
  const b = box();
  const v = voice({ on: true });
  await render(<ComposerAction box={b} voice={v} />);
  await fireEvent.press(send());
  expect(v.stop).toHaveBeenCalledTimes(1);
  expect(b.submit).not.toHaveBeenCalled();
});
