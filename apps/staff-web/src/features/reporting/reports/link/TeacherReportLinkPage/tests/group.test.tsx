import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { withSibling } from '@ab/shared/testing';
import { t } from '@ab/web-kit';
import { formResponse, reportView } from '@/features/reporting/reports/report-fixture';
import { fillShown } from '@/features/reporting/reports/group/GroupReport/tests/fill-shown.testing';
import { TeacherReportLinkPage } from '@/features/reporting/reports/link/TeacherReportLinkPage/TeacherReportLinkPage';

vi.mock('@ab/web-kit', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  RouteLeaveGuard: (p: { when: boolean; words: { body: string } }) =>
    p.when && <output>{p.words.body}</output>,
}));

const navigate = vi.hoisted(() => vi.fn());
vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useNavigate: () => navigate,
}));

const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>();
const json = (body: unknown) =>
  Promise.resolve(new Response(JSON.stringify(body), { status: 200 }));
const SENT = reportView({ status: 'submitted', version: 1, attendance: 'on_time' });
const shown = () => screen.getByRole('article').getAttribute('aria-label');
const posts = () =>
  fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST').map(([url]) => url);

function open(openOn?: string) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TeacherReportLinkPage token="tok" openOn={openOn} />
    </QueryClientProvider>,
  );
  return screen.findByRole('article');
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockImplementation((_url, init) =>
    json(init?.method === 'POST' ? SENT : withSibling(formResponse())),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe('the report link of a lesson with two students', () => {
  it('leads through them as the portal does, each report sent by itself', async () => {
    await open();
    expect(shown()).toBe('تقرير سهيلة');
    expect(screen.getByText('أُرسل 0 من 2')).toBeTruthy();
    fillShown();
    fireEvent.click(screen.getByRole('button', { name: t.reports.group.send.replace('{name}', 'سهيلة') }));
    await waitFor(() => expect(shown()).toBe('تقرير آية'));
    expect(screen.getByText('تم استلام تقرير سهيلة. بقي تقرير آية.')).toBeTruthy();
    expect(screen.getByText('لم يُرسل بعد تقرير آية.')).toBeTruthy();
    expect(navigate).toHaveBeenLastCalledWith(
      expect.objectContaining({ search: { student: 's-2' }, replace: true }),
    );
    expect(posts()).toEqual(['http://api.test/public/teacher-report/tok/reports/r-1/submit']);
  });

  it('opens on the student the link names', async () => {
    await open('s-2');
    expect(shown()).toBe('تقرير آية');
  });
});
