import { lastDayState, type AcademyClock } from '../last-day';
import type { PaperAudience } from '../paper-kinds';
import type { PapersChip } from './papers-chip.schemas';
import type { DatedPaper, PaperKindRule, PaperOwner, PapersInput } from './papers-chip.types';

const IS_MEANT_FOR: Readonly<Record<PaperAudience, (owner: PaperOwner) => boolean>> = {
  everyone: () => true,
  teachers: (owner) => owner.is_teacher,
  abroad: (owner) => owner.is_abroad,
};

/** Whether a person is asked for a paper of this kind (or may add one, when it is optional). */
export const isKindFor = (
  kind: Pick<PaperKindRule, 'audience' | 'active'>,
  owner: PaperOwner,
): boolean => kind.active && IS_MEANT_FOR[kind.audience](owner);

const papersOf = (kind: PaperKindRule, { papers }: PapersInput) =>
  papers.filter((paper) => paper.kind_id === kind.id);

/** The required kinds meant for the person with no paper at all; an ended one is there. */
export const missingKinds = (input: PapersInput): PaperKindRule[] =>
  input.kinds.filter(
    (kind) => kind.required && isKindFor(kind, input.owner) && papersOf(kind, input).length === 0,
  );

/** The kind's longest running paper; one without a last day outlasts all others. */
function datedOf(kind: PaperKindRule, input: PapersInput, clock: AcademyClock): DatedPaper[] {
  const held = papersOf(kind, input).map((p) =>
    lastDayState(p.valid_until, kind.remind_days, clock),
  );
  const [longest] = held
    .map(({ state, days_left }) => ({ state, days_left: days_left ?? Number.POSITIVE_INFINITY }))
    .sort((a, b) => b.days_left - a.days_left);
  return longest === undefined ? [] : [{ ...longest, kind: kind.name }];
}

function datedChip(input: PapersInput, clock: AcademyClock): PapersChip {
  const dated = input.kinds
    .filter((kind) => kind.active)
    .flatMap((kind) => datedOf(kind, input, clock))
    .sort((a, b) => a.days_left - b.days_left);
  const [first] = dated.filter((paper) => paper.state !== 'valid');
  if (first === undefined) return { state: 'complete' };
  return first.state === 'ended'
    ? { state: 'ended', kind: first.kind }
    : { state: 'ending', kind: first.kind, days_left: first.days_left };
}

/** Missing papers first, then the one that ended or ends first (docs/design/hr/Staff.dc.html). */
export function papersChip(input: PapersInput, clock: AcademyClock): PapersChip {
  const count = missingKinds(input).length;
  return count > 0 ? { state: 'missing', count } : datedChip(input, clock);
}
