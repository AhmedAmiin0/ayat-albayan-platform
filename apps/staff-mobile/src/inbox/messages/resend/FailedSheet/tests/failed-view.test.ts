import { failed, message } from '@/inbox/shared/thread-fixtures';
import { failedView } from '@/inbox/messages/resend/FailedSheet/failed-view';

const windowed = message({
  id: 'c3333333-3333-4333-8333-333333333333',
  direction: 'outbound',
  status: 'failed',
  error_code: 'reopen_failed',
  body: 'text',
  click_to_chat: 'https://wa.me/x',
});

test('a failed template shows why and its wa.me link, and retries only a retryable code', () => {
  expect(failedView(failed)).toMatchObject({
    why: true,
    viaWhatsApp: false,
    link: failed.click_to_chat,
  });
  expect(failedView({ ...failed, error_code: '131042' }).retryable).toBe(false);
});

test('a text stopped by the window sends via WhatsApp and has no wa.me link', () => {
  expect(failedView(windowed)).toMatchObject({ viaWhatsApp: true, link: null });
});

test('a queued row shows why only for a real reason, never the sending claim', () => {
  const queued = { ...failed, status: 'queued' as const };
  expect(failedView({ ...queued, error_code: '190' })).toMatchObject({
    why: true,
    retryable: false,
  });
  expect(failedView({ ...queued, error_code: 'sending' }).why).toBe(false);
  expect(failedView({ ...queued, error_code: null }).why).toBe(false);
});

test('a row without a link has none', () => {
  expect(failedView({ ...failed, click_to_chat: null }).link).toBeNull();
});
