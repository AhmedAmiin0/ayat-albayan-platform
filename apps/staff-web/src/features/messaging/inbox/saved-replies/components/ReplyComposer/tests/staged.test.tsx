import { currentServerNow } from '@ab/client-core';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { clearDraft } from '@/features/messaging/inbox/composer/lib/draft-store';
import { message, PHONE, thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { PROFILE, REPLIES } from '@/features/messaging/inbox/saved-replies/lib/fixture';
import { ReplyComposer } from '@/features/messaging/inbox/saved-replies/components/ReplyComposer/ReplyComposer';
import { getStaged, setStaged } from '@/features/messaging/inbox/saved-replies/lib/staged-store';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const OPEN = { session_open: true, last_inbound_at: currentServerNow().toISOString() };

function show() {
  routeFetch(apiFetch, [
    ['/saved-replies', REPLIES],
    ['/me/profile', PROFILE],
  ]);
  renderWithClient(<ReplyComposer thread={thread(OPEN)} context={{}} leading={null} />);
}
const box = () =>
  screen.getByRole<HTMLTextAreaElement>('textbox', { name: t.inbox.composer.messageLabel });
async function pick(search: string) {
  fireEvent.change(box(), { target: { value: `/${search}` } });
  const [option] = within(await screen.findByRole('listbox')).getAllByRole('option');
  if (option) fireEvent.mouseDown(option);
}
const stageCalls = () => apiSend.mock.calls.filter((c) => String(c[1]).endsWith('/stage'));

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
  clearDraft(PHONE);
  setStaged(PHONE, null);
});

describe('ReplyComposer: which file is staged', () => {
  it("a pick that replaces the box without a file drops the earlier reply's file", async () => {
    show();
    await pick('الأسعار');
    expect(screen.getByText('الأسعار.pdf')).toBeTruthy();
    await pick('الترحيب');
    expect(screen.queryByText('الأسعار.pdf')).toBeNull();
    expect(getStaged(PHONE)).toBeNull();
  });

  it('a reply added after typed text keeps the staged file', async () => {
    show();
    await pick('الأسعار');
    fireEvent.click(screen.getByRole('button', { name: t.crm.inbox.composer.quickReplies }));
    const [first] = within(await screen.findByRole('listbox')).getAllByRole('option');
    if (first) fireEvent.mouseDown(first);
    expect(screen.getByText('الأسعار.pdf')).toBeTruthy();
  });

  it('a file staged while a text is in flight waits for its own send', async () => {
    let finish: (v: unknown) => void = () => undefined;
    apiSend.mockImplementation((_m: string, path: string) =>
      new Promise((resolve) => (finish = resolve)).then(() => message({ id: path })),
    );
    show();
    await pick('الأسعار');
    fireEvent.click(screen.getByRole('button', { name: t.crm.inbox.composer.send }));
    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(1));
    const before = getStaged(PHONE)?.requestId;
    await pick('الأسعار');
    expect(getStaged(PHONE)?.requestId).not.toBe(before);
    await act(async () => finish(null));
    await act(async () => new Promise((r) => setTimeout(r, 20)));
    expect(stageCalls()).toHaveLength(0);
    expect(screen.getByText('الأسعار.pdf')).toBeTruthy();
  });
});
