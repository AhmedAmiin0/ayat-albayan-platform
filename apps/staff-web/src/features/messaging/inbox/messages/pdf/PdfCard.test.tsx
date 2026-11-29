import { pdfMetaLine } from '@ab/shared';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { MessageMedia } from '@/features/messaging/inbox/messages/components/MessageMedia';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { mockCall } from '@ab/testing/mock-call';
import { PAGE, PAGE_1, PDF_URL, THUMB, label, row, servePdf, viewLabel } from './pdf-card-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
const serve = (page: () => Promise<unknown>) => servePdf(mockApi, page);

describe('PdfCard', () => {
  afterEach(() => mockApi.reset('read'));

  it('a family’s PDF shows the thumb, name and meta line with no click; nothing signs the file yet', async () => {
    serve(async () => PAGE);
    renderWithClient(<MessageMedia message={row({ direction: 'inbound' })} />);
    const meta = pdfMetaLine(PAGE, t.inbox.pdf);
    const card = await screen.findByRole('link', { name: label('خطة الحفظ.pdf', meta) });
    expect(card.getAttribute('target')).toBe('_blank');
    expect(card.getAttribute('rel')).toContain('noopener');
    expect(card.querySelector('img')?.getAttribute('src')).toBe(THUMB);
    expect(card.textContent).toContain(meta);
    expect(screen.queryByRole('button', { name: viewLabel })).toBeNull();
    expect(
      mockApi
        .reads()
        .map((r): [string] => [r.path])
        .map(([p]) => p),
    ).toEqual([PAGE_1]);
  });

  it('a click opens a tab at once and sends it to the PDF signed on that click (W6)', async () => {
    serve(async () => PAGE);
    const tab = { opener: {}, location: { assign: vi.fn() }, close: vi.fn() };
    const open = vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window);
    renderWithClient(<MessageMedia message={row()} />);
    fireEvent.click(await screen.findByRole('link', { name: new RegExp(t.inbox.pdf.type) }));
    expect(open).toHaveBeenCalledWith('', '_blank');
    await waitFor(() => expect(tab.location.assign).toHaveBeenCalledWith(PDF_URL));
    expect(tab.opener).toBeNull();
    open.mockRestore();
  });

  it('a file that cannot be signed closes that tab and keeps the card (page 1 stays)', async () => {
    mockApi.onRead(async ({ path }) => {
      if (path.endsWith('/pdf/1')) return PAGE;
      throw new ApiError(502, { code: 'meta_error' });
    });
    const tab = { opener: {}, location: { assign: vi.fn() }, close: vi.fn() };
    const open = vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window);
    renderWithClient(<MessageMedia message={row()} />);
    const card = await screen.findByRole('link', {
      name: label('خطة الحفظ.pdf', pdfMetaLine(PAGE, t.inbox.pdf)),
    });
    fireEvent.click(card);
    await waitFor(() => expect(tab.close).toHaveBeenCalled());
    expect(card.querySelector('img')?.getAttribute('src')).toBe(THUMB);
    open.mockRestore();
  });

  it('while page 1 is asked: the card at once (aria-busy, an empty strip, «PDF» as its meta line)', async () => {
    let answer: (page: unknown) => void = () => undefined;
    serve(() => new Promise((r) => (answer = r)));
    const { container } = { container: document.body };
    renderWithClient(<MessageMedia message={row()} />);
    const card = await waitFor(() => {
      const a = container.querySelector('a[aria-busy="true"]');
      if (!a) throw new Error('no card yet');
      return a;
    });
    expect(card.getAttribute('aria-label')).toBe(label('خطة الحفظ.pdf', t.inbox.pdf.type));
    expect(card.querySelector('img')).toBeNull();
    answer(PAGE);
    await waitFor(() => expect(card.querySelector('img')?.getAttribute('src')).toBe(THUMB));
    await waitFor(() => expect(card.getAttribute('aria-busy')).toBe('false'));
  });
});
