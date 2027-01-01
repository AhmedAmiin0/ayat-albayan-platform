import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { SiblingMerge } from './SiblingMerge';

vi.mock('@tanstack/react-router', async () => ({ Link: (await import('@/features/reporting/dashboard/link-mock')).Link }));

const api = vi.hoisted(() => ({ mergeStudents: vi.fn() }));
vi.mock('@/features/people/students/api', async (importOriginal) => ({ ...(await importOriginal<object>()), ...api }));

const ME = { id: 's1', code: 'AB-0183', name: 'سهيلة', status: 'active' as const };
const SIB = { id: 's2', code: 'AB-0190', name: 'سهيله', status: 'trial' as const };

const renderMerge = (siblings = [SIB], client = new QueryClient()) =>
  render(
    <QueryClientProvider client={client}>
      <SiblingMerge student={ME} siblings={siblings} />
    </QueryClientProvider>,
  );

describe('SiblingMerge (R-STU-03)', () => {
  it('each sibling links to their own file, with the status and code (UX-R2-17)', () => {
    renderMerge();
    const name = t.students.family.openStudent.replace('{name}', SIB.name);
    const link = screen.getByRole('link', { name });
    expect(link.getAttribute('href')).toBe('/admin/students/s2');
    expect(screen.getByText(t.enums.studentStatus.trial)).toBeTruthy();
    expect(screen.getByText('AB-0190')).toBeTruthy();
  });

  it('folds the sibling into the open profile: this student is kept', async () => {
    api.mergeStudents.mockResolvedValue({ merge_id: 'm1' });
    renderMerge();
    fireEvent.click(screen.getByRole('button', { name: t.students.mergeIntoThis }));
    fireEvent.click(screen.getByRole('button', { name: t.common.confirm }));
    expect(await screen.findByText(t.students.mergeDone)).toBeTruthy();
    expect(api.mergeStudents).toHaveBeenCalledWith({ keptId: 's1', mergedId: 's2' });
  });

  it('a merge moves lessons, packages, payments and reports: every open read refreshes', async () => {
    api.mergeStudents.mockResolvedValue({ merge_id: 'm1' });
    const client = new QueryClient();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    renderMerge([SIB], client);
    fireEvent.click(screen.getByRole('button', { name: t.students.mergeIntoThis }));
    fireEvent.click(screen.getByRole('button', { name: t.common.confirm }));
    await screen.findByText(t.students.mergeDone);
    expect(invalidate).toHaveBeenCalledWith();
  });

  it('renders nothing without siblings', () => {
    const { container } = renderMerge([]);
    expect(container.textContent).toBe('');
  });
});
