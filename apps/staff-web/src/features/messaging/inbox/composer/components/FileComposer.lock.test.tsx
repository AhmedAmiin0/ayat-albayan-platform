import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { getDraft } from '@/features/messaging/inbox/composer/lib/draft-store';
import { FileComposer } from './FileComposer';
import { message, PHONE } from '@/features/messaging/inbox/testing/inbox-fixture';
import { lastOwnSend } from '@/features/messaging/inbox/composer/lib/own-send';
import { clearTabMemories } from '@/features/messaging/inbox/shared/tab-memory';
import { TextComposer } from './TextComposer';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
const uploadToSignedUrl = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/lib/http/supabase', () => ({
  supabase: { storage: { from: () => ({ uploadToSignedUrl }) } },
}));

const SIGNED = {
  bucket: 'wa-media',
  path: 'out/u-1/r/abc.pdf',
  token: 'tok',
  signed_url: 'https://x',
};
const PDF = new File([new Uint8Array(20)], 'جدول.pdf', { type: 'application/pdf' });
const SENT_ID = 'c3333333-3333-4333-8333-333333333333';
const SENT = message({
  id: SENT_ID,
  lead_id: null,
  direction: 'outbound',
  status: 'sent',
  body: null,
  media_mime: 'application/pdf',
});
let client: QueryClient;

/** The upload URL answers at once; POST /file answers with `send` (a promise or a row). */
function route(send: () => unknown) {
  mockApi.onWrite(async ({ method: _m, path }) =>
    path.endsWith('/file-upload-url') ? SIGNED : send(),
  );
}
const fileCalls = () =>
  mockApi
    .writes()
    .map((r): [string, string, unknown] => [r.method, r.path, r.body])
    .filter(([, path]) => path.endsWith('/file'));
const show = (onDone = vi.fn(), withText = false) =>
  render(
    <QueryClientProvider client={client}>
      <section aria-label="file">
        <FileComposer phone={PHONE} file={PDF} onDone={onDone} />
      </section>
      {withText && (
        <section aria-label="text">
          <TextComposer phone={PHONE} />
        </section>
      )}
    </QueryClientProvider>,
  );
const sendButton = (area = 'file') =>
  within(screen.getByRole('region', { name: area })).getByRole<HTMLButtonElement>('button', {
    name: area === 'file' ? t.inbox.composer.sendFile : t.crm.inbox.composer.send,
  });

beforeEach(() => {
  client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  uploadToSignedUrl.mockResolvedValue({ error: null });
});
afterEach(() => {
  mockApi.reset('write');
  uploadToSignedUrl.mockReset();
  clearTabMemories();
});

describe('FileComposer: the chat’s send lock and sign-out', () => {
  it('shares the in-flight lock with the message box, both ways', async () => {
    let resolve: (v: unknown) => void = () => undefined;
    route(() => new Promise((r) => (resolve = r)));
    show(vi.fn(), true);
    fireEvent.click(sendButton());
    await waitFor(() => expect(fileCalls()).toHaveLength(1));
    fireEvent.change(screen.getByRole('textbox', { name: t.inbox.composer.messageLabel }), {
      target: { value: 'أهلًا' },
    });
    expect(sendButton('text').disabled).toBe(true);
    expect(sendButton().disabled).toBe(true);
    resolve(SENT);
    await waitFor(() => expect(sendButton('text').disabled).toBe(false));
  });

  it('a send settling after a sign-out leaves nothing in the next tab', async () => {
    let resolve: (v: unknown) => void = () => undefined;
    route(() => new Promise((r) => (resolve = r)));
    const view = show();
    fireEvent.click(sendButton());
    await waitFor(() => expect(fileCalls()).toHaveLength(1));
    clearTabMemories();
    view.unmount();
    resolve(SENT);
    await waitFor(() => expect(client.isMutating()).toBe(0));
    expect(lastOwnSend(PHONE)).toBeUndefined();
    expect(getDraft(PHONE)).toEqual({ text: '', failed: null });
  });
});
