import { counted } from '@ab/core';
import { paperKindName, type PapersChip, type PapersChipState } from '@ab/shared';
import { locale, t, type IconName } from '@ab/web-kit';

const C = t.hr.papers.chip;

/** What a chip carries, with a rest value for what its state does not have. */
interface Facts {
  count: number;
  days_left: number;
}

const TEXT: Readonly<Record<PapersChipState, (facts: Facts) => string>> = {
  complete: () => C.complete,
  missing: ({ count }) => counted(C.missing, count),
  ended: () => C.ended,
  ending: ({ days_left }) => (days_left === 0 ? C.endsToday : counted(C.endsIn, days_left)),
  past_keep: ({ count }) => counted(C.pastKeep, count),
};

export function chipText(chip: PapersChip): string {
  const { kind, ...facts } = { count: 0, days_left: 0, kind: null, ...chip };
  const text = TEXT[chip.state](facts);
  return kind === null ? text : text.replace('{kind}', paperKindName(kind, locale));
}

export const CHIP_LOOK = {
  complete: { tone: 'ok', icon: 'check' },
  missing: { tone: 'bad', icon: 'x' },
  ended: { tone: 'bad', icon: 'clock' },
  ending: { tone: 'act', icon: 'clock' },
  past_keep: { tone: 'neutral', icon: 'clock' },
} as const satisfies Record<PapersChipState, { tone: string; icon: IconName }>;
