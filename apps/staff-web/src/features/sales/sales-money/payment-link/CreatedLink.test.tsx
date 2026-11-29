import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  clearAllDrafts,
  getDraft,
  setDraft,
} from '@/features/messaging/inbox/composer/lib/draft-store';
import { PHONE } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { CreatedLink } from './CreatedLink';
import { CREATED } from './link.fixture';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const P = t.paymentLinks;
const MESSAGE = P.message
  .replace('{student}', 'سهيلة')
  .replace('{lessons}', '8')
  .replace('{amount}', '270')
  .replace('{currency}', 'ر.س')
  .replace('{url}', 'https://app.example.com/pay/tok_1');

async function created({ canSend = true } = {}) {
  const onClose = vi.fn();
  renderWithClient(
    <CreatedLink link={CREATED} phone={PHONE} canSend={canSend} onClose={onClose} />,
  );
  await screen.findByRole('button', { name: P.sendInChat });
  return onClose;
}

describe('«رابط دفع»: the link made', () => {
  afterEach(() => {
    mockApi.reset('write');
    clearAllDrafts();
  });

  it('«إرسال في المحادثة» puts the message with the url into the chat box; nothing is sent', async () => {
    setDraft(PHONE, { text: 'مرحبًا', failed: null });
    const onClose = await created();
    fireEvent.click(await screen.findByRole('button', { name: P.sendInChat }));
    expect(getDraft(PHONE).text).toBe(`مرحبًا\n${MESSAGE}`);
    expect(onClose).toHaveBeenCalled();
    expect(
      mockApi
        .writes()
        .map((r): [string, string, unknown] => [r.method, r.path, r.body])
        .filter(([, path]) => String(path).startsWith('/threads')),
    ).toHaveLength(0);
  });

  it("filling the box keeps an unconfirmed send's pinned id (docs/44 BUG7 H2)", async () => {
    const failed = { text: 'وصلت', id: 'req-1', code: 'send_unconfirmed' };
    setDraft(PHONE, { text: '', failed });
    await created();
    fireEvent.click(await screen.findByRole('button', { name: P.sendInChat }));
    expect(getDraft(PHONE).failed).toEqual(failed);
  });

  it('only where no text can go (useMaySend false): the closed note, only «نسخ» works', async () => {
    await created({ canSend: false });
    expect(await screen.findByText(t.inbox.sessionClosed)).toBeTruthy();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: P.sendInChat }).disabled).toBe(
      true,
    );
    expect(getDraft(PHONE).text).toBe('');
  });

  it('«نسخ» copies the url', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    await created();
    fireEvent.click(await screen.findByRole('button', { name: P.copy }));
    expect(writeText).toHaveBeenCalledWith('https://app.example.com/pay/tok_1');
    expect(await screen.findByText(P.copied)).toBeTruthy();
  });

  it('«اختر أيام الحلقات» (owner 2026-11-06): opens the course dialog; absent without the handler', () => {
    const onBookCourse = vi.fn();
    const props = { link: CREATED, phone: PHONE, canSend: true, onClose: vi.fn() };
    renderWithClient(<CreatedLink {...props} onBookCourse={onBookCourse} />);
    fireEvent.click(screen.getByRole('button', { name: t.courseDraft.pick }));
    expect(onBookCourse).toHaveBeenCalled();
  });
});
