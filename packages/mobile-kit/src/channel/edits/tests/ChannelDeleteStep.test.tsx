import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../lib/i18n/i18n';
import { ChannelDeleteStep } from '../ChannelDeleteStep';

const a = t.studentChannel.actions;
const exits = () => ({ onConfirm: jest.fn(), onCancel: jest.fn() });

test('the sender is asked to delete for everyone; confirm and cancel reach the menu', async () => {
  const on = exits();
  await render(<ChannelDeleteStep admin={false} busy={false} problem={null} {...on} />);
  expect(screen.getByText(`${a.deleteTitle} ${a.deleteBody}`)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: a.deleteConfirm }));
  expect(on.onConfirm).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByRole('button', { name: t.common.cancel }));
  expect(on.onCancel).toHaveBeenCalledTimes(1);
});

test('the admin is told the delete is moderation', async () => {
  await render(<ChannelDeleteStep admin busy={false} problem={null} {...exits()} />);
  expect(screen.getByText(`${a.deleteTitle} ${a.moderateBody}`)).toBeTruthy();
});

test('busy disables the confirm', async () => {
  await render(<ChannelDeleteStep admin={false} busy problem={null} {...exits()} />);
  expect(screen.getByRole('button', { name: a.deleteConfirm })).toBeDisabled();
});

test('a refusal is said in words as an alert; none shows no alert', async () => {
  const { rerender } = await render(
    <ChannelDeleteStep admin={false} busy={false} problem="too late" {...exits()} />,
  );
  expect(screen.getByRole('alert')).toHaveTextContent('too late');
  await rerender(<ChannelDeleteStep admin={false} busy={false} problem={null} {...exits()} />);
  expect(screen.queryByRole('alert')).toBeNull();
});
