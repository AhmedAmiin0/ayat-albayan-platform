import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { clearAllDrafts } from '@/features/messaging/inbox/composer/lib/draft-store';
import { PHONE } from '@/features/messaging/inbox/testing/inbox-fixture';
import { clearOwnSends, lastOwnSend } from '@/features/messaging/inbox/composer/lib/own-send';
import { TextComposer } from './TextComposer';
import { sentText, uid } from '@/features/messaging/inbox/testing/sent-fixture';
import { bySend, mockCall } from '@ab/testing/mock-call';

const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const client = new QueryClient({
  defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
});
const show = () =>
  render(
    <QueryClientProvider client={client}>
      <TextComposer phone={PHONE} />
    </QueryClientProvider>,
  );
const box = () =>
  screen.getByRole<HTMLTextAreaElement>('textbox', { name: t.inbox.composer.messageLabel });
const button = () =>
  screen.getByRole<HTMLButtonElement>('button', { name: t.crm.inbox.composer.send });
const type = (text: string) => fireEvent.change(box(), { target: { value: text } });
const sentBody = (call: number) =>
  apiSend.mock.calls[call]?.[2] as { text: string; clientRequestId: string };

afterEach(() => {
  apiSend.mockReset();
  clearAllDrafts();
  clearOwnSends();
});

describe('TextComposer: a remounted box never replays a send (rule 8)', () => {
  it('pending → remount («قالب» twice) → other text: blocked until the first answers, then a new id, draft kept', async () => {
    let resolve: (v: unknown) => void = () => undefined;
    apiSend.mockReturnValueOnce(new Promise((r) => (resolve = r)));
    const first = show();
    type('الأولى');
    fireEvent.click(button());
    first.unmount();
    show();
    type('الثانية');
    expect(button().disabled).toBe(true); // that chat's send is still in flight
    resolve(sentText({ id: uid('m-1'), status: 'sent' }));
    await waitFor(() => expect(button().disabled).toBe(false));
    expect(box().value).toBe('الثانية'); // the old box's success never wipes it
    expect(lastOwnSend(PHONE)).toBe(uid('m-1'));
    apiSend.mockResolvedValueOnce(sentText({ id: uid('m-2'), status: 'sent' }));
    fireEvent.click(button());
    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(2));
    expect(sentBody(1).text).toBe('الثانية');
    expect(sentBody(1).clientRequestId).not.toBe(sentBody(0).clientRequestId);
  });

  it('a send that fails after a remount puts the text back in the new box', async () => {
    let reject: (e: unknown) => void = () => undefined;
    apiSend.mockReturnValueOnce(new Promise((_, r) => (reject = r)));
    const first = show();
    type('السلام عليكم');
    fireEvent.click(button());
    first.unmount();
    show();
    reject(new ApiError(422, null));
    await waitFor(() => expect(box().value).toBe('السلام عليكم'));
  });

  it('a failed send, then edited text → a new id; the same text again → the failed id', async () => {
    apiSend.mockRejectedValueOnce(new ApiError(422, null));
    show();
    type('السلام عليكم');
    fireEvent.click(button());
    await screen.findByRole('alert');
    type('السلام عليكم ورحمة الله');
    apiSend.mockRejectedValueOnce(new ApiError(422, null));
    fireEvent.click(button());
    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(2));
    expect(sentBody(1).clientRequestId).not.toBe(sentBody(0).clientRequestId);
    await waitFor(() => expect(button().disabled).toBe(false));
    apiSend.mockResolvedValueOnce(sentText({ id: uid('m-3'), status: 'sent' }));
    fireEvent.click(button());
    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(3));
    expect(sentBody(2).text).toBe('السلام عليكم ورحمة الله');
    expect(sentBody(2).clientRequestId).toBe(sentBody(1).clientRequestId);
  });
});
