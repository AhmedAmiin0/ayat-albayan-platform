import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { TextInput } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { ComposerPill } from './ComposerPill';

const c = t.studentChannel;
const props = () => ({
  input: createRef<TextInput>(),
  text: 'السلام عليكم',
  onText: jest.fn(),
  onSelection: jest.fn(),
  emoji: false,
  onEmoji: jest.fn(),
  onFocus: jest.fn(),
  recording: false,
  recordedMs: 0,
  onCancelRecording: jest.fn(),
});

test('the box shows the text and passes typing and the selection on', async () => {
  const p = props();
  await render(<ComposerPill {...p} />);
  const box = screen.getByLabelText(c.messageLabel);
  expect(box.props.value).toBe('السلام عليكم');
  await fireEvent.changeText(box, 'وعليكم');
  await fireEvent(box, 'selectionChange', { nativeEvent: { selection: { start: 1, end: 2 } } });
  expect(p.onText).toHaveBeenCalledWith('وعليكم');
  expect(p.onSelection).toHaveBeenCalledWith({ start: 1, end: 2 });
});

test('the emoji button names where it goes and answers', async () => {
  const p = props();
  await render(<ComposerPill {...p} />);
  await fireEvent.press(screen.getByRole('button', { name: c.emoji }));
  expect(p.onEmoji).toHaveBeenCalledTimes(1);
  await render(<ComposerPill {...p} emoji />);
  expect(screen.getByRole('button', { name: c.keyboard })).toBeTruthy();
});

test('attach shows only where the app picks files', async () => {
  const onAttach = jest.fn();
  await render(<ComposerPill {...props()} />);
  expect(screen.queryByRole('button', { name: c.media.attach })).toBeNull();
  await render(<ComposerPill {...props()} onAttach={onAttach} />);
  await fireEvent.press(screen.getByRole('button', { name: c.media.attach }));
  expect(onAttach).toHaveBeenCalledTimes(1);
});

test('recording: the recording bar replaces the box, and its cancel answers', async () => {
  const p = { ...props(), recording: true, recordedMs: 5000 };
  await render(<ComposerPill {...p} />);
  expect(screen.queryByLabelText(c.messageLabel)).toBeNull();
  expect(screen.getByTestId('channel-recording')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: c.media.cancel }));
  expect(p.onCancelRecording).toHaveBeenCalledTimes(1);
});
