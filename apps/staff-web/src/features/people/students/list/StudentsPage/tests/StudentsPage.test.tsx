import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { studentListItemFixture } from '@ab/shared/testing';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { StudentsPage } from '@/features/people/students/list/StudentsPage';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const ROW = studentListItemFixture({ id: 's1', guardian_name: 'ام جود' });

function renderPage(props: { search?: string; page?: number } = {}) {
  const page = { items: [ROW], total: 45, page: props.page ?? 1, pageSize: 20 };
  mockApi.onRead(({ path }) => Promise.resolve(path.startsWith('/students?') ? page : []));
  const onChange = vi.fn();
  const onOpen = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StudentsPage
        search={props.search ?? ''}
        page={props.page ?? 1}
        onChange={onChange}
        onOpen={onOpen}
      />
    </QueryClientProvider>,
  );
  return { onChange, onOpen };
}

describe('StudentsPage (R-STU-01, R-NFR-08)', () => {
  it('lists students with Arabic enum labels and opens a profile on click', async () => {
    const { onOpen } = renderPage();
    fireEvent.click(await screen.findByText('سهيلة'));
    expect(onOpen).toHaveBeenCalledWith('s1');
    expect(within(screen.getByRole('table')).getByText(t.enums.studentStatus.active)).toBeTruthy();
    expect(screen.getByText(t.students.noTeacher)).toBeTruthy();
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/students?page=1&pageSize=20' });
  });

  it('search resets to page 1', async () => {
    const { onChange } = renderPage({ page: 2 });
    fireEvent.change(screen.getByRole('textbox', { name: t.common.search }), {
      target: { value: ' 0501 ' },
    });
    fireEvent.click(screen.getByRole('button', { name: t.common.search }));
    expect(onChange).toHaveBeenCalledWith({ search: '0501', page: 1, filters: {} });
  });

  it('pages through 45 results 20 at a time', async () => {
    const { onChange } = renderPage({ page: 3 });
    await screen.findByText(t.common.showing.replace('{shown}', '5').replace('{total}', '45'));
    expect(screen.getByRole('button', { current: 'page' }).textContent).toBe('3');
    expect(screen.getByRole('button', { name: t.common.nextPage })).toHaveProperty(
      'disabled',
      true,
    );
    fireEvent.click(screen.getByRole('button', { name: t.common.prevPage }));
    expect(onChange).toHaveBeenCalledWith({ search: '', page: 2, filters: {} });
  });

  it('the add button opens the create dialog', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: t.students.add }));
    expect(screen.getByRole('dialog', { name: t.students.add })).toBeTruthy();
  });
});
