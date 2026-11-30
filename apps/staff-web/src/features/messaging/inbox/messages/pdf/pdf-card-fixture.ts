import type { MessageView } from '@ab/shared';
import type { MockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { message } from '@/features/messaging/inbox/testing/inbox-fixture';

// A chat PDF like WhatsApp's on the web: page 1 as a card, no click first.
export const PDF_URL = 'https://storage.test/wa-media/m-1.pdf?token=x';
export const THUMB = 'https://storage.test/wa-media/pdf/m-1/1.jpg?token=x';
export const PAGE = {
  url: THUMB,
  expires_at: '2026-10-29T12:00:00Z',
  page: 1,
  pages: 12,
  bytes: Math.round(1.2 * 1024 * 1024),
};
export const row = (patch: Partial<MessageView> = {}) =>
  message({
    id: 'm-1',
    body: null,
    media_mime: 'application/pdf',
    media_name: 'خطة الحفظ.pdf',
    ...patch,
  });
export const servePdf = (mockApi: MockCall, page: () => Promise<unknown>) =>
  mockApi.onRead(async ({ path }) =>
    path.endsWith('/pdf/1')
      ? page()
      : { url: PDF_URL, expires_at: '2026-10-29T12:00:00Z', mime: 'application/pdf' },
  );
export const PAGE_1 = '/threads/%2B966501234567/messages/m-1/pdf/1';
export const pageCallsOf = (mockApi: MockCall) =>
  mockApi
    .reads()
    .map((r): [string] => [r.path])
    .filter(([p]) => p === PAGE_1).length;
export const viewLabel = t.inbox.viewMedia.replace('{kind}', t.inbox.media.document);
export const label = (name: string, meta: string) =>
  `${t.inbox.pdf.open.replace('{name}', name)} · ${meta}`;
