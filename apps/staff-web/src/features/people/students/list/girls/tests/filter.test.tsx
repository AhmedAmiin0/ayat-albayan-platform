import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  answerList,
  asked,
  renderGirlsPage,
} from '@/features/people/students/list/girls/testing/girls-page';
import { GIRL } from '@/features/people/students/list/girls/testing/girls.data';
import { closeFilters, openFilters } from '@/test/open-filters';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const W = t.genderRule;
const chipName = t.table.removeFilter.replace('{filter}', `${W.filterGroup}: ${W.filter}`);
const box = () => screen.queryByRole<HTMLInputElement>('checkbox', { name: W.filter });
const filterButton = () => screen.getByRole('button', { name: new RegExp(`^${t.table.filter}`) });

describe('the filter «تحتاج إلى معلمة» (R-OPEN-02)', () => {
  beforeEach(() => mockApi.reset());

  it('ticking it asks for these girls on page 1, counts on the button and shows a chip', async () => {
    answerList(mockApi, () => ({ items: [GIRL], girls: 1 }));
    const { onChange } = renderGirlsPage({ page: 2 });
    await screen.findByText('سهيلة');
    openFilters();
    expect(screen.getByRole('group', { name: W.filterGroup })).toBeTruthy();
    expect(box()?.checked).toBe(false);
    fireEvent.click(screen.getByRole('checkbox', { name: W.filter }));
    expect(onChange).toHaveBeenCalledWith({ search: '', page: 1, filters: { woman: 'needed' } });
    await waitFor(() =>
      expect(asked(mockApi, '/students?')).toContain('/students?page=1&pageSize=20&woman=needed'),
    );
    expect(box()?.checked).toBe(true);
    closeFilters();
    expect(filterButton().textContent).toContain('1');
    expect(screen.getByRole('button', { name: chipName })).toBeTruthy();
    expect(screen.getByRole('button', { name: t.table.clearAll })).toBeTruthy();
  });

  it('it stands with the other filters, and its ✕ takes only itself away', async () => {
    answerList(mockApi, () => ({ items: [GIRL], girls: 1 }));
    const { onChange } = renderGirlsPage({ filters: { program: 'quran', woman: 'needed' } });
    fireEvent.click(await screen.findByRole('button', { name: chipName }));
    expect(onChange).toHaveBeenCalledWith({ search: '', page: 1, filters: { program: 'quran' } });
    expect(filterButton().textContent).toContain('1');
  });

  it('offered with nobody to show too: the number 0 is a number', async () => {
    answerList(mockApi, () => ({ items: [GIRL], girls: 0 }));
    renderGirlsPage();
    await screen.findByText('سهيلة');
    openFilters();
    expect(box()).toBeTruthy();
  });

  it.each([null, undefined])('not offered while the number is %s', async (girls) => {
    answerList(mockApi, () => ({ items: [GIRL], girls }));
    renderGirlsPage();
    await screen.findByText('سهيلة');
    openFilters();
    expect(screen.getByRole('checkbox', { name: t.enums.studentStatus.active })).toBeTruthy();
    expect(box()).toBeNull();
  });

  it('a kept filter whose rule is off can still be unticked in the panel', async () => {
    answerList(mockApi, () => ({ items: [GIRL], girls: null }));
    const { onChange } = renderGirlsPage({ filters: { woman: 'needed' } });
    await screen.findByText('سهيلة');
    const panel = openFilters();
    fireEvent.click(within(panel).getByRole('checkbox', { name: W.filter }));
    expect(onChange).toHaveBeenCalledWith({ search: '', page: 1, filters: {} });
  });
});
