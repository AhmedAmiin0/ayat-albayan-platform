import type { StudentListItemView } from '@ab/shared';
import type { MockCall } from '@ab/testing/mock-call';
import { listItem, page } from '@/students/shared/test-data';

export const counts = {
  new: 6,
  trial: 2,
  pending_subscription: 7,
  active: 5,
  pending_renewal: 4,
  expired: 8,
  paused: 1,
  churned: 3,
};

/** A girl whom a man teaches now, five lessons left in her package. */
export const taughtByMan = (over: Partial<StudentListItemView> = {}): StudentListItemView =>
  listItem({ id: 's5', name: 'مريم', package_remaining: 5, man_name: 'عمر', ...over });

interface GirlsServer {
  /** `girls_with_man` of the answer: null while the rule is off, absent from an older API. */
  girls?: number | null;
  /** The rows of the filter, while the rule is on. */
  waiting?: StudentListItemView[];
}

/** GET /students as the API answers it: the filter lists `waiting`; with the rule off, all. */
export function serveGirls(api: MockCall, { girls, waiting = [taughtByMan()] }: GirlsServer) {
  const all = [listItem(), taughtByMan()];
  const isFiltered = (path: string) => path.includes('woman=needed') && girls !== null;
  api.onRead(async ({ path }) => {
    if (path.startsWith('/students/status-counts')) return counts;
    if (path.startsWith('/students/teacher-options')) return [];
    return {
      ...page(isFiltered(path) ? waiting : all),
      ...(girls === undefined ? {} : { girls_with_man: girls }),
    };
  });
}

/** The addresses the list itself was read from, oldest first. */
export const listReads = (api: MockCall): string[] =>
  api
    .reads()
    .map((r) => r.path)
    .filter((path) => path.startsWith('/students?'));
