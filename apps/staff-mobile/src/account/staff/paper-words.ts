import { counted } from '@ab/core';
import { paperKindName, type PapersChip, type PapersChipState, type StaffPaper } from '@ab/shared';
import { locale, t } from '@ab/mobile-kit';
import { instantDay, localDay } from '@/core/lib/money/format';

const C = t.hr.papers.chip;
const M = t.hr.phone.papers;

type ChipOf<S extends PapersChipState> = Extract<PapersChip, { state: S }>;

const endingForm = (days: number): string => (days === 0 ? C.endsToday : counted(C.endsIn, days));

const CHIP: { [S in PapersChipState]: (chip: ChipOf<S>) => string } = {
  complete: () => C.complete,
  missing: ({ count }) => counted(C.missing, count),
  ended: ({ kind }) => C.ended.replace('{kind}', paperKindName(kind, locale)),
  ending: ({ kind, days_left }) =>
    endingForm(days_left).replace('{kind}', paperKindName(kind, locale)),
  past_keep: ({ count }) => counted(C.pastKeep, count),
};

const wordsOf = <S extends PapersChipState>(chip: ChipOf<S> & { state: S }): string =>
  CHIP[chip.state](chip);

/** The worst of a person's papers as one line. */
export const chipWords = (chip: PapersChip): string => wordsOf(chip);

export const paperName = ({ title, kind }: StaffPaper): string =>
  title ?? paperKindName(kind, locale);

const lastDay = ({ valid_until }: StaffPaper): string =>
  valid_until === null ? M.noUntil : M.lastDay.replace('{date}', localDay(valid_until));

/** A waiting paper has no last day anybody checked, so its line says when it was sent. */
export const paperNote = (paper: StaffPaper, tz: string): string =>
  paper.state === 'waiting'
    ? M.sentOn.replace('{date}', instantDay(paper.added_at, tz))
    : lastDay(paper);
