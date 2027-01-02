import { isPastKeep } from '../keep';
import { hasLeft, lastDayState, outlasts, type AcademyClock } from '../last-day';
import { isSentByPeople, type PaperAudience } from '../paper-kinds';
import { isAccepted, paperLastDay, type HeldPaper } from '../paper-state';
import type { PapersChip } from './papers-chip.schemas';
import type {
  DatedPaper,
  PaperKindRule,
  PaperOwner,
  PapersChipInput,
  PapersInput,
} from './papers-chip.types';

const IS_MEANT_FOR: Readonly<Record<PaperAudience, (owner: PaperOwner) => boolean>> = {
  everyone: () => true,
  teachers: (owner) => owner.is_teacher,
  abroad: (owner) => owner.lives_abroad === true,
};

/** Whether a person is asked for a paper of this kind (or may add one, when it is optional). */
export const isKindFor = (
  kind: Pick<PaperKindRule, 'audience' | 'active'>,
  owner: PaperOwner,
): boolean => kind.active && IS_MEANT_FOR[kind.audience](owner);

const papersOf = (kind: PaperKindRule, { papers }: PapersInput) =>
  papers.filter((paper) => paper.kind_id === kind.id && isAccepted(paper));

/**
 * The required kinds meant for the person with no accepted paper at all; an ended one is there.
 * Nothing is missing for somebody who has left.
 */
export const missingKinds = (input: PapersInput, clock: AcademyClock): PaperKindRule[] =>
  input.kinds.filter(
    (kind) =>
      kind.required &&
      isKindFor(kind, input.owner) &&
      !hasLeft(input.owner, clock) &&
      papersOf(kind, input).length === 0,
  );

/**
 * The last day that counts for a kind, as its reminders read it: one without a last day silences
 * none (an id for life beside a passport), except an open contract, which follows the older one.
 */
function lastDayOf(papers: readonly HeldPaper[], contracts: PapersInput['contracts']) {
  const held = papers.map((paper) => ({
    isContract: paper.contract_id !== null,
    day: paperLastDay(paper, contracts),
  }));
  const isOpenContract = held.some(({ isContract, day }) => isContract && day === null);
  const days = isOpenContract ? [] : held.flatMap(({ day }) => day ?? []);
  return days.find((day) => !days.some((other) => outlasts(other, day))) ?? null;
}

function datedOf(kind: PaperKindRule, input: PapersInput, clock: AcademyClock): DatedPaper[] {
  const papers = papersOf(kind, input);
  if (papers.length === 0) return [];
  const lastDay = lastDayOf(papers, input.contracts);
  const { state, days_left } = lastDayState(lastDay, kind.remind_days, clock);
  const { name_ar, name_en } = kind;
  return [{ state, days_left: days_left ?? Number.POSITIVE_INFINITY, kind: { name_ar, name_en } }];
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

/** Nothing is asked of somebody who has left; only what may be deleted by now is said. */
function leftChip(
  { kinds, papers, replaced, owner }: PapersChipInput,
  clock: AcademyClock,
): PapersChip {
  const past = new Set(kinds.filter((kind) => isPastKeep(kind, owner, clock)).map(({ id }) => id));
  const held = [...papers.map((paper) => paper.kind_id), ...replaced];
  const count = held.filter((kindId) => past.has(kindId)).length;
  return count > 0 ? { state: 'past_keep', count } : { state: 'complete' };
}

/** Missing papers first, then the one that ended or ends first (docs/design/hr/Staff.dc.html). */
export function papersChip(input: PapersChipInput, clock: AcademyClock): PapersChip {
  if (hasLeft(input.owner, clock)) return leftChip(input, clock);
  const count = missingKinds(input, clock).length;
  return count > 0 ? { state: 'missing', count } : datedChip(input, clock);
}

/**
 * The same line for the person's own eyes: a kind they cannot send is not theirs to miss, while
 * the days of the paper the office added are told as ever. How long the academy keeps a paper is
 * the office's to know, so no kind has an end to that here.
 */
export const ownPapersChip = (input: PapersChipInput, clock: AcademyClock): PapersChip => {
  const kinds = input.kinds.map((kind) => ({
    ...kind,
    keep_months: null,
    required: kind.required && isSentByPeople(kind),
  }));
  return papersChip({ ...input, kinds }, clock);
};
