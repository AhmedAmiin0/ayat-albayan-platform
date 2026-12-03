import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { studentListItemFixture } from '@ab/shared/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { StudentsPage } from '@/features/people/students/list/StudentsPage';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const ROW = studentListItemFixture({ id: 's1' });
const PAGE = { items: [ROW], total: 1, page: 1, pageSize: 20 };

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <StudentsPage search="" page={1} onChange={vi.fn()} onOpen={vi.fn()} />
    </QueryClientProvider>,
  );
}

describe('StudentsPage: a failed list is not «loading» (UX-R2-21)', () => {
  beforeEach(() => {
    let failed = false;
    mockApi.reset('read');
    mockApi.onRead(async ({ path }) => {
      const firstList = path.startsWith('/students?') && !failed;
      failed ||= firstList;
      const answer = path.startsWith('/students?') ? PAGE : [];
      return firstList ? Promise.reject(new Error('offline')) : answer;
    });
  });

  it('shows the error with a retry, never the loading text, and the retry reads again', async () => {
    renderPage();
    const retry = await screen.findByRole('button', { name: t.common.retry });
    expect(screen.getByText(t.common.loadFailed)).toBeTruthy();
    expect(screen.queryByText(t.common.loading)).toBeNull();
    fireEvent.click(retry);
    expect(await screen.findByText(ROW.name)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.common.retry })).toBeNull();
  });
});
