import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { studentListItemFixture } from '@ab/shared/testing';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { openFilters } from '@/test/open-filters';
import type { StudentsSearch } from '@/features/people/students/list/search';
import { StudentsPage } from '@/features/people/students/list/StudentsPage';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const ROW = studentListItemFixture({
  id: 's1',
  guardian_name: 'أم جود',
  teacher_name: 'أبرار',
});

function renderPage(state: Partial<StudentsSearch>, total = 1) {
  mockApi.onRead(({ path }) =>
    Promise.resolve(
      path.startsWith('/students?')
        ? { items: total ? [ROW] : [], total, page: 1, pageSize: 20 }
        : [],
    ),
  );
  const onChange = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StudentsPage search="" page={2} {...state} onChange={onChange} onOpen={vi.fn()} />
    </QueryClientProvider>,
  );
  return onChange;
}

const filterLabel = (col: string) => t.table.filterBy.replace('{col}', col);

describe('StudentsPage sort + column filters (R-NFR-08)', () => {
  it('sends sort, dir and the column filters to GET /students', () => {
    renderPage({ sort: { sort: 'guardian', dir: 'desc' }, columns: { code: '018' } });
    const qs = new URLSearchParams([
      ['page', '2'],
      ['pageSize', '20'],
      ['sort', 'guardian'],
      ['dir', 'desc'],
      ['code', '018'],
    ]);
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: `/students?${qs}` });
  });

  it('six data columns sort; a header click goes to page 1 and keeps the filters', async () => {
    const onChange = renderPage({ filters: { program: 'quran' } });
    await screen.findByText('أم جود');
    expect(
      screen.getAllByRole('columnheader').filter((th) => th.hasAttribute('aria-sort')),
    ).toHaveLength(6);
    fireEvent.click(screen.getByRole('button', { name: t.students.teacher }));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 1,
        filters: { program: 'quran' },
        sort: { sort: 'teacher', dir: 'asc' },
      }),
    );
  });

  it('the page search is the toolbar box; code, name and guardian search boxes sit in the «تصفية» panel', async () => {
    renderPage({});
    await screen.findByText('أم جود');
    expect(screen.getByRole('textbox', { name: t.common.search })).toBeTruthy();
    expect(screen.queryByRole('searchbox', { name: filterLabel(t.students.code) })).toBeNull();
    openFilters();
    for (const col of [t.students.code, t.students.name, t.students.guardian]) {
      expect(screen.getByRole('searchbox', { name: filterLabel(col) })).toBeTruthy();
    }
    expect(screen.queryByRole('combobox', { name: filterLabel(t.students.teacher) })).toBeNull();
  });

  it('no match under a column filter: «not found», not the empty academy', async () => {
    renderPage({ columns: { name: 'زيد' } }, 0);
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
    expect(screen.queryByText(t.students.empty)).toBeNull();
  });
});
