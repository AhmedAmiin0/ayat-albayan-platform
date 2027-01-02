import type { ReportFormResponse } from '@ab/shared';
import { formServer } from '@ab/shared/testing';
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

/** The api's answers; the form's report ids name whose report is written. */
export function serveForm(read: Mock, send: Mock, form: ReportFormResponse) {
  const server = formServer(form);
  read.mockImplementation((path: string) =>
    Promise.resolve(path === '/lessons/l-1/report-form' ? server.form() : []),
  );
  send.mockImplementation((method: string, path: string) =>
    Promise.resolve(server.write({ method, path })),
  );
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
