import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../lib/i18n/i18n';
import { channelMessage } from '../../testing/channel-fixtures';
import { ComposerAbove } from './ComposerAbove';

const m = t.studentChannel.media;
const quiet = { problem: null, uploading: false, recording: false, replyTo: null };

test('nothing to say: nothing is shown', async () => {
  await render(<ComposerAbove {...quiet} onCancelReply={jest.fn()} />);
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.queryByText(m.uploading)).toBeNull();
});

test('a problem and a recording are read out as alerts', async () => {
  const problem = 'الملف أكبر من المسموح';
  await render(<ComposerAbove {...quiet} problem={problem} recording onCancelReply={jest.fn()} />);
  const alerts = screen.getAllByRole('alert').map((a) => a.props.children);
  expect(alerts).toEqual([problem, m.recording]);
});

test('an upload in progress says so', async () => {
  await render(<ComposerAbove {...quiet} uploading onCancelReply={jest.fn()} />);
  expect(screen.getByText(m.uploading)).toBeTruthy();
});

test('a reply shows its quote, and its cancel answers', async () => {
  const onCancelReply = jest.fn();
  const replyTo = channelMessage({ body: 'راجع سورة الملك' });
  await render(<ComposerAbove {...quiet} replyTo={replyTo} onCancelReply={onCancelReply} />);
  expect(screen.getByText('راجع سورة الملك')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button'));
  expect(onCancelReply).toHaveBeenCalledTimes(1);
});
