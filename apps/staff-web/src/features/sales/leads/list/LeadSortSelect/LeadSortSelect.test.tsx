import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { LeadSortSelect } from './LeadSortSelect';

describe('LeadSortSelect (UX-10)', () => {
  it('a labelled select shows the current order, the default by its name', () => {
    render(<LeadSortSelect sort={{}} onSort={vi.fn()} />);
    const select = screen.getByRole('combobox', { name: t.leads.sortBy });
    expect((select as HTMLSelectElement).selectedOptions[0]?.textContent).toBe(t.leads.sort.recent);
  });

  it('a pick sends the order; the default clears sort and dir', () => {
    const onSort = vi.fn();
    render(<LeadSortSelect sort={{ sort: 'name' }} onSort={onSort} />);
    const select = screen.getByRole('combobox', { name: t.leads.sortBy });
    fireEvent.change(select, { target: { value: 'created_at:desc' } });
    expect(onSort).toHaveBeenLastCalledWith({ sort: 'created_at', dir: 'desc' });
    fireEvent.change(select, { target: { value: '' } });
    expect(onSort).toHaveBeenLastCalledWith({ sort: undefined, dir: undefined });
  });
});
