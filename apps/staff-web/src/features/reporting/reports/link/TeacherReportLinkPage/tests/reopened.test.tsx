import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { formResponse, reportView } from '@/features/reporting/reports/report-fixture';
import { TeacherReportLinkPage } from '@/features/reporting/reports/link/TeacherReportLinkPage/TeacherReportLinkPage';

const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>();
const json = (body: unknown) =>
  Promise.resolve(new Response(JSON.stringify(body), { status: 200 }));
const drafts = () => fetchMock.mock.calls.filter(([, init]) => init?.method === 'PUT');
const client = new QueryClient({ defaultOptions: { queries: { staleTime: 300_000 } } });
const open = async () => {
  const page = render(
    <QueryClientProvider client={client}>
      <TeacherReportLinkPage token="tok" />
    </QueryClientProvider>,
  );
  await screen.findByRole('article');
  return page;
};
const homework = () => screen.getByLabelText<HTMLTextAreaElement>(t.reports.homework);

beforeEach(() => vi.stubGlobal('fetch', fetchMock));
afterEach(() => vi.unstubAllGlobals());

it('the report link opened again shows the draft that was saved through it', async () => {
  fetchMock.mockImplementation((_url, init) => {
    const saved = drafts().length > 0 ? { homework: 'سورة الملك' } : {};
    return json(init?.method === 'PUT' ? reportView(saved) : formResponse({}, saved));
  });
  const page = await open();
  fireEvent.change(homework(), { target: { value: 'سورة الملك' } });
  await waitFor(() => expect(drafts()).toHaveLength(1), { timeout: 3000 });
  await screen.findByText(/حُفظت المسودة/);
  page.unmount();
  await open();
  expect(homework().value).toBe('سورة الملك');
});
