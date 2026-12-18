import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { bar, FIRST, marks, renderChat, SECOND, startSelecting } from './select-harness';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

interface ForwardBody {
  messageId: string;
  targets: string[];
  clientRequestId: string;
}

const phoneOf = (i: number) => `+96650000000${String(i)}`;
const CHATS = Array.from({ length: 7 }, (_, i) =>
  thread({ phone_e164: phoneOf(i), display_name: `محادثة ${String(i)}`, session_open: i !== 1 }),
);
const chat = (dialog: HTMLElement, i: number) =>
  within(dialog).getByRole<HTMLInputElement>('checkbox', {
    name: new RegExp(`محادثة ${String(i)}`),
  });

async function openForward() {
  routeFetch(apiFetch, [['/threads?', { items: CHATS, total: 7, page: 1, pageSize: 30 }]]);
  renderChat();
  startSelecting();
  fireEvent.click(marks()[1] as HTMLElement);
  fireEvent.click(bar().getByRole('button', { name: t.inbox.forward.action }));
  const dialog = await screen.findByRole('dialog', { name: t.inbox.forward.titleMany.two });
  await within(dialog).findByText('محادثة 0');
  return dialog;
}

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('forwarding several messages', () => {
  it('up to five chats; one past 24 h cannot be picked and says why', async () => {
    const dialog = await openForward();
    const pickUpTo = t.crm.inbox.select.forwardPick.replace('{max}', '5');
    expect(within(dialog).getByText(pickUpTo)).toBeTruthy();
    expect(chat(dialog, 1).disabled).toBe(true);
    expect(within(dialog).getByText(t.crm.inbox.select.windowPassed)).toBeTruthy();
    for (const i of [0, 2, 3, 4, 5]) fireEvent.click(chat(dialog, i));
    expect(chat(dialog, 6).disabled).toBe(true);
  });

  it('each message goes through today’s forward path, oldest first, to the same chats', async () => {
    const dialog = await openForward();
    fireEvent.click(chat(dialog, 2));
    fireEvent.click(chat(dialog, 0));
    const sentTo = (phone: string) => ({ phone, sent: true, message_id: 'x' });
    apiSend.mockImplementation((_m: string, _p: string, body: { targets: string[] }) =>
      Promise.resolve({ results: body.targets.map(sentTo) }),
    );
    fireEvent.click(within(dialog).getByRole('button', { name: t.inbox.forward.send }));
    expect(await screen.findByText(t.crm.inbox.select.forwarded)).toBeTruthy();
    const bodies = apiSend.mock.calls.map((c) => c[2] as ForwardBody);
    expect(apiSend.mock.calls.every((c) => c[1] === '/threads/forward')).toBe(true);
    expect(bodies.map((b) => b.messageId)).toEqual([FIRST.id, SECOND.id]);
    expect(bodies.every((b) => b.targets.join() === [phoneOf(2), phoneOf(0)].join())).toBe(true);
    expect(new Set(bodies.map((b) => b.clientRequestId)).size).toBe(2);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.queryByRole('toolbar', { name: t.inbox.multi.bar })).toBeNull();
  });

  it('a failure keeps the dialog; the retry reuses each message’s request id', async () => {
    const dialog = await openForward();
    fireEvent.click(chat(dialog, 0));
    apiSend.mockRejectedValue(new Error('offline'));
    fireEvent.click(within(dialog).getByRole('button', { name: t.inbox.forward.send }));
    expect((await within(dialog).findByRole('alert')).textContent).toContain(t.inbox.forward.error);
    fireEvent.click(within(dialog).getByRole('button', { name: t.inbox.forward.send }));
    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(2));
    const ids = apiSend.mock.calls.map((c) => (c[2] as ForwardBody).clientRequestId);
    expect(ids[0]).toBe(ids[1]);
  });
});
