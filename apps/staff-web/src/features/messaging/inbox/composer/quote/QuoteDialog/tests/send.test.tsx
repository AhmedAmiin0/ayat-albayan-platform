import { z } from 'zod';
import { offerText, type Quote } from '@ab/money';
import ar from '@ab/shared/i18n/ar.json';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { fakePricingApi } from '@/features/finance/pricing/fake-pricing-api';
import { t } from '@ab/web-kit';
import { threadKeys } from '@/features/messaging/inbox/api/keys';
import { getDraft, setDraft } from '@/features/messaging/inbox/composer/lib/draft-store';
import { thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { QuoteDialog } from '@/features/messaging/inbox/composer/quote/QuoteDialog/QuoteDialog';
import { sentText, uid } from '@/features/messaging/inbox/testing/sent-fixture';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const PHONE = '+966501234567';
const SA = '/pricing/quote?country=SA&duration=45&tier=standard&students=1&discount=0';
const TEXT = offerText(fakePricingApi(SA) as Quote, ar.pricing);
const q = t.inbox.quote;
const button = (name: string) => screen.getByRole('button', { name });

async function show(open = true) {
  const done = { onClose: vi.fn(), onFilled: vi.fn() };
  renderWithClient(
    <QuoteDialog thread={thread({ phone_e164: PHONE, session_open: open })} {...done} />,
  );
  await screen.findByTestId('quote-text');
  return done;
}

beforeEach(() => {
  mockApi.onRead(async ({ path }) => fakePricingApi(path));
  setDraft(PHONE, { text: '', failed: null });
});
afterEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
  cleanup();
});

it('«أرسل العرض» posts the offer once through the chat text route, even on a double click', async () => {
  mockApi.onWrite(() => new Promise(() => undefined));
  await show();
  const send = button(q.send);
  fireEvent.click(send);
  fireEvent.click(send);
  await waitFor(() => expect(mockApi.writes()).not.toHaveLength(0));
  expect(mockApi.writes()).toHaveLength(1);
  const [method, path, body] = mockApi
    .writes()
    .map((r): [string, string, unknown] => [r.method, r.path, r.body])[0] as [
    string,
    string,
    { text: string; clientRequestId: string },
  ];
  expect([method, path, body.text]).toEqual([
    'POST',
    `/threads/${encodeURIComponent(PHONE)}/text`,
    TEXT,
  ]);
  expect(body.clientRequestId).toMatch(/^[0-9a-f-]{36}$/);
});

it('a sent offer closes the sheet', async () => {
  // The API echoes the offer it sent (another body would be a replay of a first offer).
  mockApi.onWrite(async ({ body }) =>
    sentText({ id: uid('m1'), body: z.object({ text: z.string() }).parse(body).text }),
  );
  const { onClose } = await show();
  fireEvent.click(button(q.send));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
});

it('a 2xx carrying another offer (a replay of the first) keeps the sheet open with the note', async () => {
  mockApi.onWrite(() => sentText({ id: uid('m0'), body: 'عرض سابق', replayed: true }));
  const { onClose } = await show();
  fireEvent.click(button(q.send));
  expect(await screen.findByText(t.inbox.error.send_replayed)).toBeTruthy();
  expect(onClose).not.toHaveBeenCalled();
});

it('«عدّل قبل الإرسال» puts the offer in the box after what was typed, and sends nothing', async () => {
  setDraft(PHONE, { text: 'مرحبًا', failed: null });
  const { onClose, onFilled } = await show();
  fireEvent.click(button(q.edit));
  expect(getDraft(PHONE).text).toBe(`مرحبًا\n${TEXT}`);
  expect(onFilled).toHaveBeenCalled();
  expect(onClose).toHaveBeenCalled();
  expect(mockApi.writes()).toHaveLength(0);
});

it('outside the 24 h window: send and edit are disabled with the closed note; copy still works', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  await show(false);
  expect(screen.getByText(t.inbox.sessionClosed)).toBeTruthy();
  expect(button(q.send).hasAttribute('disabled')).toBe(true);
  expect(button(q.edit).hasAttribute('disabled')).toBe(true);
  fireEvent.click(button(q.copy));
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(TEXT));
  expect(await screen.findByText(q.copied)).toBeTruthy();
  expect(mockApi.writes()).toHaveLength(0);
});

it('a 409 session_closed refetches the thread so the sheet locks send and edit', async () => {
  const { ApiError } = await import('@ab/web-kit');
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'session_closed' })));
  const client = renderWithClient(
    <QuoteDialog
      thread={thread({ phone_e164: PHONE, session_open: true })}
      onClose={vi.fn()}
      onFilled={vi.fn()}
    />,
  );
  const refetch = vi.spyOn(client, 'invalidateQueries');
  await screen.findByTestId('quote-text');
  fireEvent.click(button(q.send));
  expect(await screen.findByText(t.inbox.error.session_closed)).toBeTruthy();
  await waitFor(() => expect(refetch).toHaveBeenCalledWith({ queryKey: threadKeys.detail(PHONE) }));
  expect(refetch).not.toHaveBeenCalledWith({ queryKey: threadKeys.all });
});
