import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  answerList,
  asked,
  renderGirlsPage,
} from '@/features/people/students/list/girls/testing/girls-page';
import { GIRL } from '@/features/people/students/list/girls/testing/girls.data';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const W = t.genderRule;
const COUNTS_PATH = '/students/status-counts';
const kinds = () => screen.getByRole('group', { name: t.studentLists.kinds });
const chip = `${W.filterGroup}: ${W.filter}`;

describe('the kinds and the empty list under the filter (R-OPEN-02)', () => {
  beforeEach(() => mockApi.reset());

  it('the kinds stand without numbers, and nobody asks for them', async () => {
    answerList(mockApi, () => ({ items: [GIRL], girls: 1 }));
    renderGirlsPage({ filters: { woman: 'needed', status: 'active' } });
    await screen.findByText('سهيلة');
    expect(kinds().textContent).not.toMatch(/\d/);
    expect(asked(mockApi, COUNTS_PATH)).toEqual([]);
  });

  it('a kind narrows the girls and keeps the filter', async () => {
    answerList(mockApi, () => ({ items: [GIRL], girls: 1 }));
    const { onChange } = renderGirlsPage({ filters: { woman: 'needed' } });
    await screen.findByText('سهيلة');
    fireEvent.click(screen.getByRole('button', { name: t.studentLists.active }));
    expect(onChange).toHaveBeenCalledWith({
      search: '',
      page: 1,
      filters: { woman: 'needed', status: 'active' },
    });
  });

  it('the numbers come back with the whole list, asked without the filter', async () => {
    answerList(mockApi, () => ({ items: [GIRL], girls: 1 }));
    renderGirlsPage({ filters: { woman: 'needed' } });
    const remove = t.table.removeFilter.replace('{filter}', chip);
    fireEvent.click(await screen.findByRole('button', { name: remove }));
    await waitFor(() => expect(kinds().textContent).toMatch(/\d/));
    expect(asked(mockApi, COUNTS_PATH)).toEqual([COUNTS_PATH]);
  });

  it('nobody waits: the decided words, not «no result» and not an empty academy', async () => {
    answerList(mockApi, () => ({ items: [], girls: 0 }));
    renderGirlsPage({ filters: { woman: 'needed' } });
    expect(await screen.findByText(W.noneWaiting)).toBeTruthy();
    expect(screen.queryByText(t.common.notFound)).toBeNull();
    expect(screen.queryByText(t.students.empty)).toBeNull();
  });

  it.each([
    ['a kind', { filters: { woman: 'needed', status: 'active' } } as const],
    ['a search', { search: 'xyz', filters: { woman: 'needed' } } as const],
  ])('nobody found with %s too: today’s words', async (_case, view) => {
    answerList(mockApi, () => ({ items: [], girls: 2 }));
    renderGirlsPage(view);
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
    expect(screen.queryByText(W.noneWaiting)).toBeNull();
  });
});
