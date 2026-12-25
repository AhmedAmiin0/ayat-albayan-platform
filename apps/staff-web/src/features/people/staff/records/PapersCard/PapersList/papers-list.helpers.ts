import type { StaffPaper, StaffPapers } from '@ab/shared';

/** What waits for the office comes first; the rest stays as the server ordered it. */
export const waitingFirst = (papers: readonly StaffPaper[]): StaffPaper[] => [
  ...papers.filter(({ state }) => state === 'waiting'),
  ...papers.filter(({ state }) => state !== 'waiting'),
];

export const missingKinds = ({ kinds }: StaffPapers) => kinds.filter(({ missing }) => missing);
