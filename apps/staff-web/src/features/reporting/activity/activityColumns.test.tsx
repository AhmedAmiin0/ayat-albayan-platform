import type { ActivityView } from '@ab/shared';
import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { publicConfigQuery, t } from '@ab/web-kit';
import { openFilters } from '@/test/open-filters';
import { ActivityPage } from './ActivityPage';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
afterEach(() => mockApi.reset());

const A = t.activity;
/** What only the staff module writes in the log. */
const STAFF_ITEMS = [A.entities.staff, A.entities.departments, A.entities.hr];
const STAFF_ACTIONS = [
  A.entities.staff,
  A.entities.departments,
  A.groups.staffPapers,
  A.groups.myPapers,
  A.groups.paperKinds,
];
const written: ActivityView = {
  id: 'r1',
  at: '2026-10-05T09:00:00Z',
  actor_id: 'u1',
  actor_name: 'أحمد',
  actor_role: 'admin',
  action: 'paperKinds.update',
  method: 'PATCH',
  route: '/hr/paper-kinds/:id',
  entity: 'paper-kinds',
  entity_id: 'k1',
  status: 200,
  duration_ms: 42,
  meta: {},
};

async function open(staffFile: boolean) {
  mockApi.onRead(() => ({ items: [written], total: 1, page: 1, pageSize: 25 }));
  const client = new QueryClient();
  client.setQueryData(publicConfigQuery.queryKey, {
    ...PUBLIC_SETTING_DEFAULTS,
    hr_enabled: staffFile,
    hr_staff_file_enabled: staffFile,
    custom: {},
  });
  render(
    <QueryClientProvider client={client}>
      <ActivityPage search={{ page: 1, sort: {}, filters: {} }} onSearch={vi.fn()} />
    </QueryClientProvider>,
  );
  await screen.findByRole('table');
  openFilters();
}
/** The choices of one column's filter, value and words, without «all». */
const choices = (column: string) =>
  within(screen.getByRole('combobox', { name: t.table.filterBy.replace('{col}', column) }))
    .getAllByRole<HTMLOptionElement>('option')
    .filter(({ value }) => value !== '')
    .map(({ value, textContent }) => ({ value, words: textContent }));
const wordsOf = (column: string) => choices(column).map(({ words }) => words);

describe('the filters of «سجل النشاط» and the staff file', () => {
  it.each([false, true])('no choice is a raw key (staff file on: %s)', async (staffFile) => {
    await open(staffFile);
    for (const column of [A.action, A.entity])
      expect(choices(column).filter(({ value, words }) => value === words)).toEqual([]);
  });

  it('off: neither filter offers what only the staff module writes', async () => {
    await open(false);
    expect(wordsOf(A.action).filter((words) => STAFF_ACTIONS.includes(words))).toEqual([]);
    expect(wordsOf(A.entity).filter((words) => STAFF_ITEMS.includes(words))).toEqual([]);
    expect(wordsOf(A.entity)).toContain(A.entities.students);
  });

  it('off: a line that is there still reads in words', async () => {
    await open(false);
    const table = within(screen.getByRole('table'));
    expect(table.getByText(A.actions.paperKinds.update)).toBeTruthy();
    expect(table.getByText(A.entities['paper-kinds'])).toBeTruthy();
  });

  it('on: both offer them', async () => {
    await open(true);
    expect(wordsOf(A.action)).toEqual(expect.arrayContaining(STAFF_ACTIONS));
    expect(wordsOf(A.entity)).toEqual(expect.arrayContaining(STAFF_ITEMS));
  });
});
