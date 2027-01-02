import type { StaffPapersFilter } from '@ab/shared';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { askedPages, openList, type ListScene } from '@/features/people/staff/testing/list-host';
import { HUDA } from '@/features/people/staff/testing/people';
import { closeFilters, openFilters } from '@/test/open-filters';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/people/staff/testing/fake-link')).FakeLink,
}));
afterEach(() => mockApi.reset());

const L = t.hr.list;
const last = () => askedPages(mockApi).at(-1);

async function openPapersField(search: ListScene['search'] = {}) {
  openList(mockApi, { search, pages: [HUDA] });
  await screen.findByRole('link', { name: HUDA.name });
  const panel = within(openFilters());
  const papers = panel.getByRole<HTMLSelectElement>('combobox', { name: L.filters.papers });
  const offered = () => [...papers.options].map(({ value }) => value).filter(Boolean);
  return { panel, papers, offered };
}
const WORKS: StaffPapersFilter[] = ['missing', 'ended', 'ending', 'complete', 'waiting'];

describe('the papers a list can be filtered by', () => {
  it('nobody who works has papers past their keep time, so that is not offered', async () => {
    const { offered } = await openPapersField();
    expect(offered()).toEqual(WORKS);
  });

  it('who is away works too', async () => {
    const { offered } = await openPapersField({ state: 'away' });
    expect(offered()).toEqual(WORKS);
  });

  it('with those who left it is, and nothing is asked of them that could be missing', async () => {
    const { panel, papers, offered } = await openPapersField();
    const state = panel.getByRole('combobox', { name: L.filters.state });
    fireEvent.change(state, { target: { value: 'left' } });
    await waitFor(() => expect(offered()).toEqual(['past_keep', 'complete']));
    fireEvent.change(papers, { target: { value: 'past_keep' } });
    await waitFor(() => expect(last()).toEqual({ state: 'left', papers: 'past_keep' }));
  });

  it('one that is chosen already stays shown, and can be taken off', async () => {
    const { papers, offered } = await openPapersField({ papers: 'past_keep' });
    expect(offered()).toEqual(['missing', 'ended', 'ending', 'past_keep', 'complete', 'waiting']);
    expect(papers.value).toBe('past_keep');
    closeFilters();
    const chip = `${L.filters.papers}: ${L.paperStates.past_keep}`;
    const name = t.table.removeFilter.replace('{filter}', chip);
    fireEvent.click(screen.getByRole('button', { name }));
    await waitFor(() => expect(last()).toEqual({}));
  });
});
