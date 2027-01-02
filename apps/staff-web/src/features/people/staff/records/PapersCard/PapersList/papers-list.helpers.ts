import type { StaffFile, StaffPaper, StaffPapers } from '@ab/shared';
import { offeredKinds } from '@/features/people/staff/records/PapersCard/PaperDialog';

/** What waits for the office comes first; the rest stays as the server ordered it. */
export const waitingFirst = (papers: readonly StaffPaper[]): StaffPaper[] => [
  ...papers.filter(({ state }) => state === 'waiting'),
  ...papers.filter(({ state }) => state !== 'waiting'),
];

/** Each missing kind, and whether the form offers it to whoever looks at this file. */
export function missingKinds(list: StaffPapers, person: StaffFile) {
  const offered = offeredKinds(list, person);
  return list.kinds
    .filter(({ missing }) => missing)
    .map((kind) => ({ kind, canAdd: offered.includes(kind) }));
}
