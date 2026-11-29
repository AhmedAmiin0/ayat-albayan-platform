import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router';
import { render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { routeTree } from '@/routeTree.gen';
import { mockCall } from '@ab/testing/mock-call';

// Google Play opens both pages from the listing and the Data safety form: no sign-in, no shell.
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => {
  mockApi.reset('read');
});

const open = (path: string) => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const history = createMemoryHistory({ initialEntries: [path] });
  const router = createRouter({ routeTree, history, context: { queryClient } });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
};

it.each([
  ['/privacy', t.legal.privacy.title],
  ['/delete-account', t.legal.deletion.title],
])(
  '%s opens signed out: no redirect to /login, only the public settings read',
  async (path, title) => {
    mockApi.onRead(() => ({}));
    const router = open(path);
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeTruthy();
    expect(router.state.location.pathname).toBe(path);
    expect(
      mockApi
        .reads()
        .map((r): [string] => [r.path])
        .map((call) => String(call[0])),
    ).toEqual(['/settings/public']);
  },
);
