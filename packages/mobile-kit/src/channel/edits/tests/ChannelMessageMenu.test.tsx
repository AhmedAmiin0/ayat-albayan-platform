import { fireEvent, waitFor } from '@testing-library/react-native';
import { ApiError } from '../../../lib/http/api';
import { t } from '../../../lib/i18n/i18n';
import { mockCall } from '@ab/testing/mock-call';
import { ago, holder, inText, msg } from './channel-menu.testing';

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

test('my message within 15 minutes: edit (PATCH, trimmed) and delete', async () => {
  const menu = await hold('teacher', msg({}));
  expect(menu.getByRole('button', { name: a.deleteForAll })).toBeTruthy();
  await fireEvent.press(menu.getByRole('button', { name: a.edit }));
  await fireEvent.changeText(menu.getByLabelText(a.editTitle), '  الحلقة بعد غد  ');
  await fireEvent.press(menu.getByRole('button', { name: a.save }));
  const path = '/teachers/me/channels/s1/messages/m1';
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'PATCH',
      path: path,
      body: { body: 'الحلقة بعد غد' },
    }),
  );
});

test('after 15 minutes only delete, asked first (DELETE)', async () => {
  const menu = await hold('teacher', msg({ created_at: ago(60) }));
  expect(menu.queryByRole('button', { name: a.edit })).toBeNull();
  await fireEvent.press(menu.getByRole('button', { name: a.deleteForAll }));
  expect(menu.getByText(inText(a.deleteBody))).toBeTruthy();
  await fireEvent.press(menu.getByRole('button', { name: a.deleteConfirm }));
  const path = '/teachers/me/channels/s1/messages/m1';
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({ method: 'DELETE', path: path, body: undefined }),
  );
});

test('a refusal is said in words (the window just closed)', async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(403, { code: 'delete_window_closed' })));
  const menu = await hold('teacher', msg({ created_at: ago(60) }));
  await fireEvent.press(menu.getByRole('button', { name: a.deleteForAll }));
  await fireEvent.press(menu.getByRole('button', { name: a.deleteConfirm }));
  expect(await menu.findByText(a.errors.delete_window_closed)).toBeTruthy();
});

test("the admin deletes anyone's message (moderation), asked first", async () => {
  const menu = await hold('admin', msg({ mine: false, created_at: ago(9999) }));
  await fireEvent.press(menu.getByRole('button', { name: a.deleteForAll }));
  expect(menu.getByText(inText(a.moderateBody))).toBeTruthy();
  await fireEvent.press(menu.getByRole('button', { name: a.deleteConfirm }));
  const path = '/students/s1/channel/messages/m1';
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({ method: 'DELETE', path: path, body: undefined }),
  );
});

test('the owning assistant edits her own message through her route (owner 2026-11-16)', async () => {
  const menu = await hold('sales', msg({ sender_role: 'sales', sender_name: 'سارة' }));
  await fireEvent.press(menu.getByRole('button', { name: a.edit }));
  await fireEvent.changeText(menu.getByLabelText(a.editTitle), 'موعد التجديد غدًا');
  await fireEvent.press(menu.getByRole('button', { name: a.save }));
  const path = '/sales/students/s1/channel/messages/m1';
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'PATCH',
      path: path,
      body: { body: 'موعد التجديد غدًا' },
    }),
  );
});
