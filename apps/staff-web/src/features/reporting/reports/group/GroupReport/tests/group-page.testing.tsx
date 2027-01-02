import type { ReportFormResponse, ReportView } from '@ab/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { act, render, screen } from '@testing-library/react';
import type { Mock } from 'vitest';
import { ReportFormPage } from '@/features/reporting/reports/ReportFormPage';

// Test-only: the signed-in form of a lesson on its own route, so leaving it is a real move.

const SENT_AT = '2026-10-03T14:05:00.000Z';
export const SENT: Partial<ReportView> = {
  status: 'submitted',
  version: 1,
  attendance: 'on_time',
  submitted_at: SENT_AT,
  edit_until: '2026-10-03T14:35:00.000Z',
};

/** The form as the server holds it: a send changes only its own student's report. */
export function serveForm(read: Mock, send: Mock, form: ReportFormResponse) {
  let held = form;
  read.mockImplementation((path: string) =>
    Promise.resolve(path === '/lessons/l-1/report-form' ? held : []),
  );
  send.mockImplementation((method: string, path: string) => {
    const id = path.split('/')[2];
    const saved = held.entries.find((e) => e.report.id === id);
    const report = { ...saved?.report, ...(method === 'POST' ? SENT : {}) } as ReportView;
    const entries = held.entries.map((e) => (e.report.id === id ? { ...e, report } : e));
    held = { ...held, entries };
    return Promise.resolve(report);
  });
}

export async function openPage(student?: string) {
  const rootRoute = createRootRoute();
  const path = (at: string, component: () => React.ReactNode) =>
    createRoute({ getParentRoute: () => rootRoute, path: at, component });
  const page = () => <ReportFormPage lessonId="l-1" role="teacher" openOn={student} />;
  const routeTree = rootRoute.addChildren([
    path('/teacher/report/l-1', page),
    path('/teacher', () => <p>today</p>),
  ]);
  const history = createMemoryHistory({ initialEntries: ['/teacher/report/l-1'] });
  const router = createRouter({ routeTree, history });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  await screen.findAllByRole('article');
  return {
    leave: () =>
      act(async () => {
        router.history.push('/teacher');
        await Promise.resolve();
      }),
  };
}
