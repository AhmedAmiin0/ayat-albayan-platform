import { t } from '@ab/mobile-kit';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { message, PHONE } from '@/inbox/shared/thread-fixtures';
import { messageSelection } from '@/inbox/thread/select';
import { emojiLabel } from '@/inbox/messages/reactions/ReactionBar';
import { openMenu } from './menu.testing';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
const mockCopy = jest.fn((_text: string) => true);
jest.mock('@/core/lib/clipboard', () => ({
  copyToClipboard: (text: string) => mockCopy(text),
}));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const I = t.inbox;
const m = message({ id: 'in1', direction: 'inbound', status: 'delivered', body: 'السلام عليكم', replyable: true, forwardable: true });
const PATH = '/threads/%2B966552147730/messages/in1/hide';
const row = (name: string) => within(screen.getByTestId('message-menu')).getByRole('button', { name });

beforeEach(() => {
  jest.useFakeTimers();
  mockCopy.mockClear();
  mockApi.reset();
});
afterEach(() => jest.useRealTimers());

test('reply sets the reply and closes', async () => {
  const s = await openMenu(m);
  await fireEvent.press(row(I.reply.action));
  expect(s.actions.setReply).toHaveBeenCalledWith(m);
  expect(s.onClose).toHaveBeenCalled();
});

test('«نسخ» copies at once and says «تم النسخ»; nothing else opens', async () => {
  const s = await openMenu(m);
  await fireEvent.press(row(I.copy.label));
  expect(mockCopy).toHaveBeenCalledWith('السلام عليكم');
  expect(s.onClose).toHaveBeenCalled();
  expect(s.actions.say).toHaveBeenCalledWith({ text: I.copy.done });
  await act(async () => jest.runOnlyPendingTimers());
  expect(s.actions.showCopy).not.toHaveBeenCalled();
});

test('a clipboard that fails opens today’s sheet to select and copy by hand', async () => {
  mockCopy.mockReturnValueOnce(false);
  const s = await openMenu(m);
  await fireEvent.press(row(I.copy.label));
  await act(async () => jest.runOnlyPendingTimers());
  expect(s.actions.say).not.toHaveBeenCalled();
  expect(s.actions.showCopy).toHaveBeenCalledWith({ title: I.copy.label, text: 'السلام عليكم' });
});

test('«تحديد جزء من النص» and forward close first, then open their sheet', async () => {
  const s = await openMenu(m);
  await fireEvent.press(row(t.crm.inbox.select.part));
  await fireEvent.press(row(I.forward.action));
  expect(s.onClose).toHaveBeenCalledTimes(2);
  await act(async () => jest.runOnlyPendingTimers());
  expect(s.actions.showCopy).toHaveBeenCalledWith({ title: I.copy.label, text: 'السلام عليكم' });
  expect(s.actions.openForward).toHaveBeenCalledWith(m);
  expect(mockCopy).not.toHaveBeenCalled();
});

test('«تحديد عدة رسائل» starts selecting in this chat with the held message picked', async () => {
  const s = await openMenu(m);
  await fireEvent.press(row(t.crm.inbox.select.many));
  expect(s.onClose).toHaveBeenCalled();
  expect(messageSelection.getState()).toMatchObject({ phone: PHONE, ids: ['in1'] });
  messageSelection.getState().clear();
});

test('the window closed: reply shown disabled with the reason, and does nothing', async () => {
  const s = await openMenu(m, { canSend: false });
  expect(row(I.reply.action)).toBeDisabled();
  expect(screen.getByText(I.sessionClosed)).toBeTruthy();
  await fireEvent.press(row(I.reply.action));
  expect(s.actions.setReply).not.toHaveBeenCalled();
});

test('a reaction sends and closes; «+» opens the emoji sheet after closing', async () => {
  const s = await openMenu(m);
  await fireEvent.press(screen.getByRole('button', { name: emojiLabel('👍') }));
  expect(s.actions.react).toHaveBeenCalledWith(m, '👍');
  await fireEvent.press(screen.getByRole('button', { name: I.reactions.more }));
  await act(async () => jest.runOnlyPendingTimers());
  expect(s.onMoreEmoji).toHaveBeenCalledWith(m);
});

test('no reaction row where the chat cannot react', async () => {
  await openMenu(m, { reactable: false });
  expect(screen.queryByTestId('reaction-bar')).toBeNull();
});

test('closing without a choice does nothing else', async () => {
  const s = await openMenu(m);
  await fireEvent.press(screen.getByRole('button', { name: t.common.close }));
  await act(async () => jest.runOnlyPendingTimers());
  expect(s.onClose).toHaveBeenCalled();
  const calls = [s.actions.setReply, s.actions.showCopy, s.actions.openForward, s.actions.react];
  calls.forEach((f) => expect(f).not.toHaveBeenCalled());
  expect(mockApi.writes()).toEqual([]);
});

test('delete asks first with the same text, then calls the same hide endpoint', async () => {
  const s = await openMenu(m);
  await fireEvent.press(row(I.hide.action));
  expect(screen.getByText(`${I.hide.title} ${I.hide.body}`)).toBeTruthy();
  expect(mockApi.writes()).toEqual([]);
  await fireEvent.press(row(I.hide.confirm));
  await waitFor(() => expect(mockApi.writes()).toContainEqual({ method: 'POST', path: PATH }));
  await waitFor(() => expect(s.onClose).toHaveBeenCalled());
});
