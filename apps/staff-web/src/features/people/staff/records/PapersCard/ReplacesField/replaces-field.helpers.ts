import type { StaffPaper, StaffPapers } from '@ab/shared';
import { t } from '@ab/web-kit';
import { dayLine, paperInText } from '@/features/people/staff/records/PapersCard/paper-text';

/** The accepted papers of one kind: only one of these can be replaced. */
export const olderPapers = ({ papers }: StaffPapers, kindId: string): StaffPaper[] =>
  papers.filter(({ kind, state }) => kind.id === kindId && state !== 'waiting');

const isRunningOut = ({ state }: StaffPaper): boolean => state === 'ended' || state === 'ending';

/** Chosen beforehand only when there is no doubt: the one paper of its kind, and it runs out. */
export function suggestedOlder(older: readonly StaffPaper[]): string {
  const [only, ...others] = older;
  return only && others.length === 0 && isRunningOut(only) ? only.id : '';
}

export const optionsOf = (older: readonly StaffPaper[]) => [
  { value: '', label: t.hr.file.papers.form.replacesNone },
  ...older.map((paper) => ({ value: paper.id, label: paperInText(paper), detail: dayLine(paper) })),
];
