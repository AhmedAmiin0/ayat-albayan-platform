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
import { z } from 'zod';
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

const studentOf = z.object({ student: z.string().optional() });

export async function openPage(student?: string) {
  const rootRoute = createRootRoute();
  const today = createRoute({
    getParentRoute: () => rootRoute,
    path: '/teacher',
    component: () => <p>today</p>,
  });
  const form = createRoute({
    getParentRoute: () => rootRoute,
    path: '/teacher/report/$lessonId',
    validateSearch: studentOf,
    component: FormRoute,
  });
  function FormRoute() {
    const { lessonId } = form.useParams();
    const navigate = form.useNavigate();
    return (
      <ReportFormPage
        lessonId={lessonId}
        role="teacher"
        openOn={form.useSearch().student}
        onOpen={(open) => void navigate({ search: { student: open }, replace: true })}
      />
    );
  }
  const routeTree = rootRoute.addChildren([form, today]);
  const first = `/teacher/report/l-1${student ? `?student=${student}` : ''}`;
  const history = createMemoryHistory({ initialEntries: [first] });
  const router = createRouter({ routeTree, history });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  await screen.findAllByRole('article');
  const go = (to: string) =>
    act(async () => {
      router.history.push(to);
      await Promise.resolve();
    });
  return {
    go,
    leave: () => go('/teacher'),
    address: () => router.state.location.href,
    readAgain: () => act(() => client.invalidateQueries()),
  };
}
