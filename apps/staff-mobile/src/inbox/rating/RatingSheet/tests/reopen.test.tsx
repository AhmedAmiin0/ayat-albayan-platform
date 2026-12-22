import type { TemplateView } from '@ab/shared';
import { aMessageView } from '@ab/shared/testing';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { meetReminder, PHONE } from '@/inbox/shared/thread-fixtures';
import { RatingSheet } from '@/inbox/rating/RatingSheet';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const mockApiSend = jest.fn();
const mockApi = mockCall();
const approved: TemplateView = { ...meetReminder, key: 'lesson_rating', status: 'approved' };
mockApi.onRead(
  byPath(async (path: string) =>
    path.startsWith('/auth/me') ? { permissions: ['feedback.write'] } : [approved],
  ),
);
mockApi.onWrite(bySend((...mockArgs: unknown[]) => mockApiSend(...mockArgs)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const sentRow = aMessageView({ phone_e164: PHONE, status: 'sent', template_key: 'lesson_rating' });
const guardian = { phone_e164: PHONE, guardian_id: 'g1', display_name: 'أم يوسف' };
const sheet = (open: boolean) => <RatingSheet open={open} thread={guardian} onClose={jest.fn()} />;
const send = () => screen.findByRole('button', { name: t.inbox.rating.send });

/** The sheet's content unmounts on close, as on Android (Sheet.android.tsx). */
async function reopen(view: Awaited<ReturnType<typeof renderWithQuery>>) {
  await view.rerender(sheet(false));
  expect(screen.queryByTestId('rating-sheet')).toBeNull();
  await view.rerender(sheet(true));
}

async function confirmSend() {
  await waitFor(async () =>
    expect((await send()).props.accessibilityState?.disabled).not.toBe(true),
  );
  await fireEvent.press(await send());
  await screen.findByRole('button', { name: t.common.cancel });
  await fireEvent.press(screen.getByRole('button', { name: t.inbox.rating.send }));
}

const open = () => renderWithQuery(sheet(true), createTestQueryClient({ meFromApi: true }));

beforeEach(() => mockApiSend.mockReset());

test('closed and opened again after it went out: sent, the button off, no second POST', async () => {
  mockApiSend.mockResolvedValue(sentRow);
  const view = await open();
  await confirmSend();
  await screen.findByText(t.inbox.rating.sent);
  await reopen(view);
  expect(await screen.findByText(t.inbox.rating.sent)).toBeTruthy();
  expect((await send()).props.accessibilityState?.disabled).toBe(true);
  await fireEvent.press(await send());
  expect(mockApiSend).toHaveBeenCalledTimes(1);
});

test('closed and opened again while sending: still in progress, one POST', async () => {
  let settle: (row: unknown) => void = () => undefined;
  mockApiSend.mockReturnValue(new Promise((resolve) => (settle = resolve)));
  const view = await open();
  await confirmSend();
  await screen.findByRole('button', { name: t.inbox.rating.sending });
  await reopen(view);
  const busy = await screen.findByRole('button', { name: t.inbox.rating.sending });
  expect(busy.props.accessibilityState?.busy).toBe(true);
  settle(sentRow);
  expect(await screen.findByText(t.inbox.rating.sent)).toBeTruthy();
  expect(mockApiSend).toHaveBeenCalledTimes(1);
});

test('a retry after a network error, across a close, keeps the request id', async () => {
  mockApiSend.mockRejectedValueOnce(new ApiError(503)).mockResolvedValue(sentRow);
  const view = await open();
  await confirmSend();
  await screen.findByText(t.inbox.rating.failed);
  await reopen(view);
  expect(await screen.findByText(t.inbox.rating.failed)).toBeTruthy();
  await confirmSend();
  expect(await screen.findByText(t.inbox.rating.sent)).toBeTruthy();
  expect(mockApiSend.mock.calls[1]?.[2]).toEqual(mockApiSend.mock.calls[0]?.[2]);
});

test('another chat starts clean: its own button and a new request id', async () => {
  mockApiSend.mockResolvedValue(sentRow);
  const view = await open();
  await confirmSend();
  await screen.findByText(t.inbox.rating.sent);
  const other = { ...guardian, phone_e164: '+966500000002', display_name: 'أم سارة' };
  await view.rerender(<RatingSheet open thread={other} onClose={jest.fn()} />);
  expect(screen.queryByText(t.inbox.rating.sent)).toBeNull();
  expect(screen.queryByRole('button', { name: t.common.cancel })).toBeNull();
  await confirmSend();
  await waitFor(() => expect(mockApiSend).toHaveBeenCalledTimes(2));
  const path = `/threads/${encodeURIComponent(other.phone_e164)}/rating`;
  expect(mockApiSend.mock.calls[1]?.[1]).toBe(path);
  expect(mockApiSend.mock.calls[1]?.[2]).not.toEqual(mockApiSend.mock.calls[0]?.[2]);
});
