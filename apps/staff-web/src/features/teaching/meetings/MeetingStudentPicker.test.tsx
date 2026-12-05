import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { studentListItemFixture } from '@ab/shared/testing';
import { MeetingStudentPicker } from './MeetingStudentPicker';
import { byPath, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const client = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

const students = (n: number) =>
  Array.from({ length: n }, (_, i) =>
    studentListItemFixture({ id: `s-${i}`, code: `AB-000${i}`, name: `طالب ${i}` }),
  );

async function search(n: number) {
  apiFetch.mockResolvedValue({ items: students(n), total: n, page: 1, pageSize: 20 });
  render(
    <QueryClientProvider client={client()}>
      <MeetingStudentPicker picked={[]} onPicked={vi.fn()} />
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByRole('textbox', { name: t.common.search }), {
    target: { value: 'طالب' },
  });
  fireEvent.submit(screen.getByRole('search'));
  await screen.findAllByRole('checkbox');
}

afterEach(() => apiFetch.mockReset());

describe('MeetingStudentPicker in the instant lesson dialog (docs/65 UX-3)', () => {
  it('shows at most six results, so the dialog body stays the one scroller', async () => {
    await search(9);
    expect(screen.getAllByRole('checkbox')).toHaveLength(6);
  });

  it('keeps a short result list whole', async () => {
    await search(2);
    expect(screen.getAllByRole('checkbox')).toHaveLength(2);
  });

  it('puts the results in a list with no scroll box of its own', async () => {
    await search(9);
    const list = screen.getAllByRole('checkbox')[0]?.closest('ul');
    expect(list?.className).not.toMatch(/overflow|max-h-/);
  });
});
