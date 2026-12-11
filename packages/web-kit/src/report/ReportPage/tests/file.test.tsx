import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { pageView, PUBLIC_ID } from '@ab/web-kit/report/page.fixture';
import { ReportPage } from '@ab/web-kit/report/ReportPage/ReportPage';

// A file link in the report PDF opens /report/:publicId?file=<id>.
const FILE_A = '00000000-0000-4000-8000-0000000000a1';
const FILE_B = '00000000-0000-4000-8000-0000000000b2';
const API = 'http://api.test';
const fetchMock = vi.fn<(url: string) => Promise<Response>>();
const json = (status: number, body: unknown) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }));
const name = (n: number) => t.reportPage.file.replace('{n}', String(n));

const twoFiles = () =>
  pageView({
    attachments: [
      { id: FILE_A, mime: 'image/png', size: 10, url: 'https://files.example/a' },
      { id: FILE_B, mime: 'audio/mpeg', size: 10, url: 'https://files.example/b' },
    ],
  });

function open(file?: string) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ReportPage publicId={PUBLIC_ID} file={file} />
    </QueryClientProvider>,
  );
}

beforeEach(() => vi.stubGlobal('fetch', fetchMock));
afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe('ReportPage ?file=: the file the PDF linked', () => {
  it('marks that file, and only that one', async () => {
    fetchMock.mockImplementation(() => json(200, twoFiles()));
    open(FILE_B);
    const b = await screen.findByRole('link', { name: name(2) });
    expect(b.getAttribute('aria-current')).toBe('true');
    expect(document.activeElement).toBe(b);
    expect(screen.getByRole('link', { name: name(1) }).getAttribute('aria-current')).toBeNull();
    expect(screen.queryByText(t.reportPage.fileGone)).toBeNull();
  });

  it('keeps the mark for a family that opened the page with its WhatsApp code', async () => {
    const routes: Record<string, () => Promise<Response>> = {
      [`${API}/report-pages/${PUBLIC_ID}`]: () => json(401, { code: 'unauthorized' }),
      [`${API}/public/report-pages/${PUBLIC_ID}`]: () => json(200, twoFiles()),
    };
    fetchMock.mockImplementation((url) => routes[url]?.() ?? json(500, {}));
    open(FILE_A);
    const a = await screen.findByRole('link', { name: name(1) });
    expect(a.getAttribute('aria-current')).toBe('true');
  });

  it('a file removed since the PDF was sent: says it is no longer available', async () => {
    fetchMock.mockImplementation(() => json(200, pageView()));
    open(FILE_B);
    expect(await screen.findByText(t.reportPage.fileGone)).toBeTruthy();
    expect(screen.getByRole('link', { name: name(1) }).getAttribute('aria-current')).toBeNull();
  });

  it('without ?file= no file is marked and nothing is said', async () => {
    fetchMock.mockImplementation(() => json(200, twoFiles()));
    open();
    await screen.findByRole('link', { name: name(1) });
    expect(screen.queryByRole('link', { current: true })).toBeNull();
    expect(screen.queryByText(t.reportPage.fileGone)).toBeNull();
  });
});
