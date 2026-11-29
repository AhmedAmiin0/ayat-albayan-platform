import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { googleStudents } from '@/features/platform/google-sync/google.fixture';
import { renderGoogle } from '@/features/platform/google-sync/google-test-utils';
import { STUDENT_PAGE_SIZE } from './StudentMap';

const apiFetch = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({ ...(await orig<object>()), apiFetch }));

const s = t.googleSync.students;

/** Made-up rows: `Student 1` … `Student n`, each with its own id. */
const manyStudents = (n: number) => {
  const [base] = googleStudents();
  return Array.from({ length: n }, (_, i) => ({
    ...base,
    student_id: `8a4b5c6d-7e8f-4a91-8b23-${String(i).padStart(12, '0')}`,
    name: `Student ${i + 1}`,
  }));
};

const rows = () => within(screen.getByRole('list', { name: s.title })).getAllByRole('listitem');

afterEach(() => apiFetch.mockReset());

describe('student folders: paged (UX-R2-9)', () => {
  it('more than a page: the first page, then the next one from the pager', async () => {
    const routes = [['/admin/google/students', manyStudents(STUDENT_PAGE_SIZE + 5)]] as const;
    renderGoogle({ tab: 'students', apiFetch, routes });
    expect(await screen.findByText('Student 1')).toBeTruthy();
    expect(rows()).toHaveLength(STUDENT_PAGE_SIZE);
    const pages = screen.getByRole('navigation', { name: t.common.pages });
    fireEvent.click(within(pages).getByRole('button', { name: /2/ }));
    expect(await screen.findByText(`Student ${STUDENT_PAGE_SIZE + 1}`)).toBeTruthy();
    expect(rows()).toHaveLength(5);
    expect(screen.queryByText('Student 1')).toBeNull();
  });

  it('a new search goes back to the first page', async () => {
    const routes = [['/admin/google/students', manyStudents(STUDENT_PAGE_SIZE + 5)]] as const;
    renderGoogle({ tab: 'students', apiFetch, routes });
    await screen.findByText('Student 1');
    const pages = screen.getByRole('navigation', { name: t.common.pages });
    fireEvent.click(within(pages).getByRole('button', { name: /2/ }));
    await screen.findByText(`Student ${STUDENT_PAGE_SIZE + 1}`);
    fireEvent.change(screen.getByRole('searchbox', { name: s.search }), {
      target: { value: 'Student' },
    });
    await waitFor(() => expect(screen.getByText('Student 1')).toBeTruthy());
    expect(rows()).toHaveLength(STUDENT_PAGE_SIZE);
  });

  it('one page only: no page steps', async () => {
    renderGoogle({ tab: 'students', apiFetch });
    await screen.findByText('Student One');
    expect(
      within(screen.getByRole('navigation', { name: t.common.pages })).queryAllByRole('button'),
    ).toHaveLength(0);
  });
});
