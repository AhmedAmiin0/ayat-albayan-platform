import { counted } from '@ab/core';
import { paperKindName, type StaffPaper, type StaffPaperState } from '@ab/shared';
import { locale, t } from '@ab/web-kit';
import { dayText } from '@/features/people/staff/records/day-text';

const P = t.hr.file.papers;
const S = t.hr.papers.states;

export const kindName = (kind: StaffPaper['kind']): string => paperKindName(kind, locale);
export const paperName = ({ title, kind }: StaffPaper): string => title ?? kindName(kind);

/** Inside a sentence: a title of its own is isolated, or a number with letters would turn round. */
export const paperInText = ({ title, kind }: StaffPaper): string =>
  title === null ? kindName(kind) : `\u2068${title}\u2069`;

const endingText = (days: number): string => (days === 0 ? P.endsToday : counted(P.daysLeft, days));

const STATE_TEXT: Readonly<Record<StaffPaperState, (daysLeft: number) => string>> = {
  valid: () => S.valid,
  ending: endingText,
  ended: () => S.ended,
  waiting: () => S.waiting,
};
export const stateText = ({ state, days_left }: StaffPaper): string =>
  STATE_TEXT[state](days_left ?? 0);

/** The day of a waiting paper is only what the person wrote. */
export function dayLine({ state, valid_until }: StaffPaper): string {
  if (valid_until === null) return P.noLastDay;
  return (state === 'waiting' ? P.written : P.lastDay).replace('{day}', dayText(valid_until));
}

/** Under the name: the kind too, when a title of its own took the kind's place. */
export const detailText = (paper: StaffPaper): string =>
  [paper.title !== null && kindName(paper.kind), dayLine(paper)].filter(Boolean).join(' · ');
