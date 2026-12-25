import { counted } from '@ab/core';
import { hrPartBuilt, type HrPart } from '@ab/settings';
import { t } from '@ab/web-kit';

const W = t.hr.settingsPage;

/**
 * How many of these parts work now, in words. A part to come never works, so «all» is said only
 * once every part of the list exists.
 */
export function partsOnText(parts: readonly { part: HrPart; live: boolean }[]): string {
  const works = parts.filter(({ part, live }) => live && hrPartBuilt(part)).length;
  const words = new Map([
    [parts.length, W.partsAll],
    [0, W.partsNone],
  ]);
  return words.get(works) ?? counted(W.partsOn, works);
}
