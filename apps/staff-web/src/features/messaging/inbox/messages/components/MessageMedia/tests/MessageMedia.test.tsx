import type { MessageView } from '@ab/shared';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { message } from '@/features/messaging/inbox/testing/inbox-fixture';
import { MessageMedia } from '@/features/messaging/inbox/messages/components/MessageMedia/MessageMedia';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const SIGNED = 'https://storage.test/wa-media/m-1.png?token=x';
const FILE_PATH = '/threads/%2B966501234567/messages/m-1/file';
const row = (patch: Partial<MessageView>) =>
  message({ id: 'm-1', body: 'صورة الاستمارة', ...patch });
const renderAt = (m: MessageView) => renderWithClient(<MessageMedia message={m} />);
const view = (kind: string) =>
  screen.getByRole('button', { name: t.inbox.viewMedia.replace('{kind}', kind) });
/**
 * The opened PDF; its page 1 has no preview (422), so it stays today's named link (PdfCard.test.tsx
 * has the card).
 */
const servePdf = () =>
  mockApi.onRead(async ({ path }) => {
    if (path.endsWith('/pdf/1')) throw new ApiError(422, { code: 'pdf_no_preview' });
    return { url: SIGNED, expires_at: '2026-10-19T12:00:00Z', mime: 'application/pdf' };
  });

describe('MessageMedia: a family image or PDF opens in the chat (W6)', () => {
  afterEach(() => mockApi.reset('read'));

  it('an image row makes no request on render; a click fetches the file and shows the thumbnail', async () => {
    mockApi.onRead(() => ({ url: SIGNED, expires_at: '2026-10-19T12:00:00Z', mime: 'image/png' }));
    renderAt(row({ media_mime: 'image/png' }));
    expect(mockApi.reads()).toHaveLength(0);
    fireEvent.click(view(t.inbox.media.image));
    const img = await screen.findByRole('img', {
      name: t.inbox.openMedia.replace('{kind}', t.inbox.media.image),
    });
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: FILE_PATH });
    expect(img.getAttribute('src')).toBe(SIGNED);
    const link = img.closest('a');
    expect(link?.getAttribute('href')).toBe(SIGNED);
    expect(link?.getAttribute('target')).toBe('_blank');
  });

  it('a PDF with no preview becomes a named link, not an image', async () => {
    servePdf();
    renderAt(row({ media_mime: 'application/pdf' }));
    fireEvent.click(
      await screen.findByRole('button', {
        name: t.inbox.viewMedia.replace('{kind}', t.inbox.media.document),
      }),
    );
    const link = await screen.findByRole('link', {
      name: t.inbox.openMedia.replace('{kind}', t.inbox.media.document),
    });
    expect(link.getAttribute('href')).toBe(SIGNED);
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('HEIC (no browser draws it) is a link too', async () => {
    mockApi.onRead(() => ({ url: SIGNED, expires_at: '2026-10-19T12:00:00Z', mime: 'image/heic' }));
    renderAt(row({ media_mime: 'image/heic' }));
    fireEvent.click(view(t.inbox.media.image));
    expect(
      await screen.findByRole('link', {
        name: t.inbox.openMedia.replace('{kind}', t.inbox.media.image),
      }),
    ).toBeTruthy();
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('a 410 says «انتهت صلاحية الملف»; another failure the generic error', async () => {
    mockApi.onRead(() => Promise.reject(new ApiError(410, { code: 'media_expired' })));
    renderAt(row({ media_mime: 'image/jpeg' }));
    fireEvent.click(view(t.inbox.media.image));
    expect((await screen.findByRole('status')).textContent).toBe(t.inbox.mediaExpired);
    document.body.innerHTML = '';
    mockApi.onRead(() => Promise.reject(new ApiError(502, { code: 'meta_error' })));
    renderAt(row({ media_mime: 'image/jpeg' }));
    fireEvent.click(view(t.inbox.media.image));
    expect((await screen.findByRole('status')).textContent).toBe(t.common.error);
  });

  it('a voice note says «تشغيل رسالة صوتية», fetches nothing on render, then plays the signed file', async () => {
    mockApi.onRead(() => ({ url: SIGNED, expires_at: '2026-10-19T12:00:00Z', mime: 'audio/ogg' }));
    renderAt(row({ media_mime: 'audio/ogg; codecs=opus' }));
    expect(mockApi.reads()).toHaveLength(0);
    fireEvent.click(
      screen.getByRole('button', {
        name: t.inbox.playMedia.replace('{kind}', t.inbox.media.audio),
      }),
    );
    await waitFor(() => expect(document.querySelector('audio')?.getAttribute('src')).toBe(SIGNED));
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: FILE_PATH });
  });

  it('an outbound PDF we sent opens too, its link named by media_name', async () => {
    servePdf();
    renderAt(
      row({ direction: 'outbound', media_mime: 'application/pdf', media_name: 'جدول الحلقات.pdf' }),
    );
    // Page 1 is requested as the card shows; with no preview the plain view button stays.
    fireEvent.click(
      await screen.findByRole('button', {
        name: t.inbox.viewMedia.replace('{kind}', t.inbox.media.document),
      }),
    );
    const link = await screen.findByRole('link', { name: 'جدول الحلقات.pdf' });
    expect(link.getAttribute('href')).toBe(SIGNED);
    // #120: a 200-char name with no break point wraps inside the bubble at 390px.
    expect(link.className).toContain('[overflow-wrap:anywhere]');
  });

  it('an image type no bubble draws keeps its label and never fetches', () => {
    renderAt(row({ media_mime: 'image/webp+sticker' }));
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText(`· ${t.inbox.mediaNotDownloaded}`)).toBeTruthy();
    expect(mockApi.reads()).toHaveLength(0);
  });
});
