import { counted, type PluralForm } from '@ab/core';

type Forms = Readonly<Record<PluralForm, string>>;
export interface PickProgressTexts {
  pickProgress: string;
  daysLeft: Forms;
  pickedTooMany: string;
  daysPicked: Forms;
  removeDays: Forms;
}
export interface PickUpToTexts extends PickProgressTexts {
  pickUpToNDays: Forms;
}

/** The progress line for `picked` of `need` days; null once exactly `need` are picked. */
export function pickProgress(
  texts: PickProgressTexts,
  picked: number,
  need: number,
): string | null {
  if (picked === need) return null;
  if (picked < need) {
    return texts.pickProgress
      .replace('{picked}', String(picked))
      .replace('{n}', String(need))
      .replace('{left}', counted(texts.daysLeft, need - picked));
  }
  return texts.pickedTooMany
    .replace('{picked}', counted(texts.daysPicked, picked))
    .replace('{remove}', counted(texts.removeDays, picked - need));
}

/**
 * The progress line for a course that takes one up to `most` days a week (courseDaysFit): what to
 * pick while nothing is, null from one to `most`, then the days to remove.
 */
export function pickUpToProgress(
  texts: PickUpToTexts,
  picked: number,
  most: number,
): string | null {
  if (picked === 0) return counted(texts.pickUpToNDays, most);
  return picked > most ? pickProgress(texts, picked, most) : null;
}
