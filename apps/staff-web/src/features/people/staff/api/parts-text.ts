import { counted } from '@ab/core';
import { t } from '@ab/web-kit';

const W = t.hr.settingsPage;

/** How many of these parts work now, in words: none, some of them, or all. */
export function partsOnText(parts: readonly { live: boolean }[]): string {
  const live = parts.filter((part) => part.live).length;
  const words = new Map([
    [parts.length, W.partsAll],
    [0, W.partsNone],
  ]);
  return words.get(live) ?? counted(W.partsOn, live);
}
