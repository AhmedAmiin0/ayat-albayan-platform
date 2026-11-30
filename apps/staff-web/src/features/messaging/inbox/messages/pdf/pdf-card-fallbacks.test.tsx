import { pdfMetaLine } from '@ab/shared';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { MessageMedia } from '@/features/messaging/inbox/messages/components/MessageMedia';
import { Content } from '@/features/messaging/inbox/messages/components/MessageContent';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { mockCall } from '@ab/testing/mock-call';
import { PAGE, PDF_URL, label, pageCallsOf, row, servePdf, viewLabel } from './pdf-card-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
const serve = (page: () => Promise<unknown>) => servePdf(mockApi, page);
const pageCalls = () => pageCallsOf(mockApi);

describe('PdfCard: name, retry, download, no preview', () => {
  afterEach(() => mockApi.reset('read'));

  it.each([
    [
      'no file name: the caption’s first line that reads as one',
      { media_name: null, body: 'plan.pdf' },
      'plan.pdf',
    ],
    [
      'no file name, no such caption: «ملف PDF», never «ملف / ملف»',
      { media_name: null, body: 'hi' },
      t.inbox.pdf.untitled,
    ],
  ])('the name: %s', async (_, patch, name) => {
    serve(async () => PAGE);
    renderWithClient(<MessageMedia message={row(patch)} />);
    expect(
      await screen.findByRole('link', { name: label(name, pdfMetaLine(PAGE, t.inbox.pdf)) }),
    ).toBeTruthy();
  });

  it('a thumb that fails to load (its URL expired in a tab left open) is asked again, once', async () => {
    serve(async () => PAGE);
    renderWithClient(<MessageMedia message={row()} />);
    const card = await screen.findByRole('link', {
      name: label('خطة الحفظ.pdf', pdfMetaLine(PAGE, t.inbox.pdf)),
    });
    const img = () => card.querySelector('img') ?? card;
    fireEvent.error(img());
    await waitFor(() => expect(pageCalls()).toBe(2));
    fireEvent.error(img());
    await new Promise((r) => setTimeout(r, 20));
    expect(pageCalls()).toBe(2);
    // Then the strip stays empty: never the browser's broken-image glyph.
    expect(card.querySelector('img')).toBeNull();
  });

  it('«تنزيل» stays under the card', async () => {
    serve(async () => PAGE);
    renderWithClient(<MessageMedia message={row()} />);
    await screen.findByRole('link', { name: new RegExp(t.inbox.pdf.type) });
    expect(
      screen.getByRole('button', {
        name: t.inbox.download.label.replace('{name}', 'خطة الحفظ.pdf'),
      }),
    ).toBeTruthy();
  });

  it('no preview (422): today’s «عرض ملف», which opens the named link, no image', async () => {
    serve(async () => {
      throw new ApiError(422, { code: 'pdf_no_preview' });
    });
    renderWithClient(<MessageMedia message={row()} />);
    fireEvent.click(await screen.findByRole('button', { name: viewLabel }));
    const link = await screen.findByRole('link', { name: 'خطة الحفظ.pdf' });
    expect(link.getAttribute('href')).toBe(PDF_URL);
    expect(pageCalls()).toBe(1);
    expect(document.querySelector('img')).toBeNull();
  });

  it('a caption that is only the name shows once, on the card; any other caption stays under it', async () => {
    serve(async () => PAGE);
    renderWithClient(<Content message={row({ media_name: null, body: 'plan.pdf\u200f' })} />);
    await screen.findByRole('link', { name: label('plan.pdf', pdfMetaLine(PAGE, t.inbox.pdf)) });
    expect(screen.getAllByText(/plan\.pdf/)).toHaveLength(1);
  });
});
