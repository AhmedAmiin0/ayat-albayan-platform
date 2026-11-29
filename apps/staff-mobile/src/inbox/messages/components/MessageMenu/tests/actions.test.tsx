import { t } from '@ab/mobile-kit';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { message } from '@/inbox/shared/thread-fixtures';
import { emojiLabel } from '@/inbox/messages/reactions/ReactionBar';
import { openMenu } from './menu.testing';

const mockApiSend = jest.fn();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  apiFetch: jest.fn(async () => null),
  apiSend: (...mockArgs: unknown[]) => mockApiSend(...mockArgs),
}));

const I = t.inbox;
const m = message({ id: 'in1', direction: 'inbound', status: 'delivered', body: 'السلام عليكم', replyable: true, forwardable: true });
const PATH = '/threads/%2B966552147730/messages/in1/hide';
const row = (name: string) => within(screen.getByTestId('message-menu')).getByRole('button', { name });

beforeEach(() => {
  jest.useFakeTimers();
  mockApiSend.mockReset().mockResolvedValue(undefined);
});
afterEach(() => jest.useRealTimers());

test('reply sets the reply and closes', async () => {
  const s = await openMenu(m);
  await fireEvent.press(row(I.reply.action));
  expect(s.actions.setReply).toHaveBeenCalledWith(m);
  expect(s.onClose).toHaveBeenCalled();
});

test('copy and forward close first, then open their sheet', async () => {
  const s = await openMenu(m);
  await fireEvent.press(row(I.copy.label));
  await fireEvent.press(row(I.forward.action));
  expect(s.onClose).toHaveBeenCalledTimes(2);
  await act(async () => jest.runOnlyPendingTimers());
  expect(s.actions.showCopy).toHaveBeenCalledWith({ title: I.copy.label, text: 'السلام عليكم' });
  expect(s.actions.openForward).toHaveBeenCalledWith(m);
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
  expect(mockApiSend).not.toHaveBeenCalled();
});

test('delete asks first with the same text, then calls the same hide endpoint', async () => {
  const s = await openMenu(m);
  await fireEvent.press(row(I.hide.action));
  expect(screen.getByText(`${I.hide.title} ${I.hide.body}`)).toBeTruthy();
  expect(mockApiSend).not.toHaveBeenCalled();
  await fireEvent.press(row(I.hide.confirm));
  await waitFor(() => expect(mockApiSend).toHaveBeenCalledWith('POST', PATH, undefined));
  await waitFor(() => expect(s.onClose).toHaveBeenCalled());
});
