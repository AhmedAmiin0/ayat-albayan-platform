import { CHANNEL_BODY_MAX } from '@ab/shared';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../lib/i18n/i18n';
import { ChannelEditForm } from '../ChannelEditForm';

const a = t.studentChannel.actions;
const form = (over: { busy?: boolean; problem?: string | null } = {}) => {
  const on = { onSave: jest.fn(), onCancel: jest.fn() };
  const view = render(
    <ChannelEditForm initial="  hello  " busy={false} problem={null} {...over} {...on} />,
  );
  return { on, view };
};
const save = () => screen.getByRole('button', { name: a.save });
const type = (text: string) => fireEvent.changeText(screen.getByLabelText(a.editTitle), text);

test('the box is prefilled; save waits for a change', async () => {
  await form().view;
  expect(screen.getByLabelText(a.editTitle)).toHaveDisplayValue('  hello  ');
  expect(save()).toBeDisabled();
  await type(' hello ');
  expect(save()).toBeDisabled();
});

test('a changed body is saved trimmed', async () => {
  const { on, view } = form();
  await view;
  await type('  hi there ');
  await fireEvent.press(save());
  expect(on.onSave).toHaveBeenCalledWith('hi there');
});

test('an empty body cannot be saved', async () => {
  await form().view;
  await type('   ');
  expect(save()).toBeDisabled();
});

test('a body over the limit is refused in words', async () => {
  await form().view;
  await type('x'.repeat(CHANNEL_BODY_MAX + 1));
  expect(save()).toBeDisabled();
  const over = t.studentChannel.tooLong.replace('{n}', String(CHANNEL_BODY_MAX));
  expect(screen.getByRole('alert')).toHaveTextContent(over);
});

test('the API refusal is shown; no note without one', async () => {
  await form({ problem: 'closed' }).view;
  expect(screen.getByRole('alert')).toHaveTextContent('closed');
  await screen.unmount();
  await form().view;
  expect(screen.queryByRole('alert')).toBeNull();
});

test('busy says saving and holds the save', async () => {
  await form({ busy: true }).view;
  expect(screen.getByRole('button', { name: a.saving })).toBeDisabled();
});

test('cancel goes back to the menu', async () => {
  const { on, view } = form();
  await view;
  await fireEvent.press(screen.getByRole('button', { name: t.common.cancel }));
  expect(on.onCancel).toHaveBeenCalledTimes(1);
});
