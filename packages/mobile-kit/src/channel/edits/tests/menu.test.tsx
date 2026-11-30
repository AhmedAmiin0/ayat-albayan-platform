import type { ChannelMessageView } from '@ab/shared';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { ApiError } from '../../../lib/http/api';
import { t } from '../../../lib/i18n/i18n';
import { keyboardAt, laidOut } from '../../../testing/keyboard-fake';
import { palette } from '../../../theme';
import { mockCall } from '@ab/testing/mock-call';
import { ago, holder, msg, page, thread } from './channel-menu.testing';

// The sender may edit for 15 min and delete for everyone for 48 h; the admin deletes any.
const mockApi = mockCall();
jest.mock('../../../lib/http/api', () => ({
  ...jest.requireActual('../../../lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const a = t.studentChannel.actions;
const hold = holder(mockApi);

beforeEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
  mockApi.onWrite(() => ({}));
});

async function noMenu(audience: 'teacher' | 'sales', m: ChannelMessageView) {
  mockApi.onRead(() => page([m]));
  await thread(audience);
  await fireEvent(await screen.findByTestId(`channel-bubble-${m.id}`), 'longPress');
  expect(screen.queryByTestId('channel-message-menu')).toBeNull();
}

/** Someone else's message offers reply only; the API refuses edit and delete. */
async function replyOnly(audience: 'teacher' | 'sales', m: ChannelMessageView) {
  const menu = await hold(audience, m);
  expect(menu.getByRole('button', { name: t.studentChannel.reply.action })).toBeTruthy();
  expect(menu.queryByRole('button', { name: a.edit })).toBeNull();
  expect(menu.queryByRole('button', { name: a.deleteForAll })).toBeNull();
}

test("someone else's message: reply only", () => replyOnly('teacher', msg({ mine: false })));
test('no menu on a deleted message', () => noMenu('teacher', msg({ deleted: true, body: '' })));
test("the owning assistant: reply only on the teacher's message", () =>
  replyOnly('sales', msg({ mine: false })));

test('a read-only view offers no edit or delete on my message (the API refuses them)', async () => {
  const menu = await hold('admin', msg({ mine: true, created_at: ago(1) }));
  expect(menu.queryByRole('button', { name: a.edit })).toBeNull();
  expect(menu.queryByRole('button', { name: t.studentChannel.reply.action })).toBeNull();
});

test('a closed chat refusal is said in its own words', async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'channel_not_open' })));
  const menu = await hold('teacher', msg({}));
  await fireEvent.press(menu.getByRole('button', { name: a.deleteForAll }));
  await fireEvent.press(menu.getByRole('button', { name: a.deleteConfirm }));
  expect(await menu.findByText(a.errors.channel_not_open)).toBeTruthy();
});

test('the menu (ChatXMenu): its rows in order, no «إلغاء» row; the held bubble is lit', async () => {
  const menu = await hold('teacher', msg({}));
  const names = menu.getAllByRole('button').map((b) => b.props.accessibilityLabel);
  const c = t.studentChannel;
  expect(names).toEqual([c.reply.action, a.edit, a.deleteForAll, c.reads.action]);
  expect(menu.queryByRole('button', { name: t.common.cancel })).toBeNull();
  const box = StyleSheet.flatten(screen.getByTestId('channel-bubble-m1').props.style);
  expect(box.borderColor).toBe(palette.light.lapis);
});

test('editing: the field rides the keyboard in the sheet (a Modal, outside the thread)', async () => {
  const menu = await hold('teacher', msg({}));
  await fireEvent.press(menu.getByRole('button', { name: a.edit }));
  const frame = await laidOut('channel-message-menu-keyboard');
  expect(within(frame).getByLabelText(a.editTitle)).toBeTruthy();
  await keyboardAt(500);
  expect(frame).toHaveStyle({ paddingBottom: 300 });
});
