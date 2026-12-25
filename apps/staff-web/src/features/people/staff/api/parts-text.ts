import { counted } from '@ab/core';
import { hrPartBuilt, type HrPart } from '@ab/settings';
import { t } from '@ab/web-kit';

const W = t.hr.settingsPage;

/** How many of these parts work now, in words: none, some or all of those that exist. */
export function partsOnText(parts: readonly { part: HrPart; live: boolean }[]): string {
  const built = parts.filter(({ part }) => hrPartBuilt(part));
  const live = built.filter((part) => part.live).length;
  const words = new Map([
    [built.length, W.partsAll],
    [0, W.partsNone],
  ]);
  return words.get(live) ?? counted(W.partsOn, live);
}
