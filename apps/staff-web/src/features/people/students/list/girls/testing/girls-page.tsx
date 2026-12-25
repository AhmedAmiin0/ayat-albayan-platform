import type { MockCall } from '@ab/testing/mock-call';
import type { StudentListItem } from '@ab/shared';
import { studentListItemFixture } from '@ab/shared/testing';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { useState } from 'react';
import { vi } from 'vitest';
import type { StudentsSearch } from '@/features/people/students/list/search';
import { StudentsPage } from '@/features/people/students/list/StudentsPage';

export const LONG = 'لطيفة بنت عبد الرحمن بن عبد العزيز آل عبد اللطيف';
export const LONG_MAN = 'عبد الرحمن بن عبد العزيز بن محمد آل عبد اللطيف';

/** A girl a man teaches now, with five lessons left in her package. */
export const GIRL = studentListItemFixture({
  id: 's1',
  name: 'سهيلة',
  teacher_name: 'أ. عمر',
  man_name: 'أ. عمر',
  package_remaining: 5,
});
/** The same without a package. */
export const JOUD = { ...GIRL, id: 's2', name: 'جود', code: 'AB-0184', package_remaining: null };

export const COUNTS = {
  new: 1,
  trial: 2,
  pending_subscription: 1,
  active: 9,
  pending_renewal: 0,
  expired: 1,
  paused: 1,
  churned: 0,
};

export interface ListAnswer {
  items?: StudentListItem[];
  /** Absent: an API that does not know the rule's number yet. */
  girls?: number | null;
  total?: number;
}

/** GET /students by its query, the counts of the kinds, and nothing else. */
export function answerList(api: MockCall, answer: (query: URLSearchParams) => ListAnswer): void {
  api.onRead(({ path }) => {
    if (path.startsWith('/students/status-counts')) return COUNTS;
    if (!path.startsWith('/students?')) return [];
    const { items = [], girls, total = items.length } = answer(new URLSearchParams(path.slice(10)));
    const number = girls === undefined ? {} : { girls_with_man: girls };
    return { items, total, page: 1, pageSize: 20, ...number };
  });
}

/** The page on a URL that follows its changes, as the route does it. */
export function renderGirlsPage(start: Partial<StudentsSearch> = {}) {
  const onChange = vi.fn();
  const onOpen = vi.fn();
  function Page() {
    const [view, setView] = useState<StudentsSearch>({ search: '', page: 1, ...start });
    const change = (next: StudentsSearch) => {
      onChange(next);
      setView(next);
    };
    return <StudentsPage {...view} onChange={change} onOpen={onOpen} />;
  }
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Page />
    </QueryClientProvider>,
  );
  return { onChange, onOpen };
}

/** The paths of the reads that start so, in the order they were asked. */
export const asked = (api: MockCall, start: string): string[] =>
  api
    .reads()
    .map(({ path }) => path)
    .filter((path) => path.startsWith(start));
