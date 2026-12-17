import { globalAyah, isAyah, type AyahRef } from '../../reports';
import { AYAH_WORD_COUNTS } from './mushaf-word-counts';

const DIGITS = 2;

/** Words in an ayah as the page files key them (docs/73 word keys); 0 outside the mushaf. */
export function ayahWordCount(ref: AyahRef): number {
  if (!isAyah(ref)) return 0;
  const at = (globalAyah(ref) - 1) * DIGITS;
  return Number.parseInt(AYAH_WORD_COUNTS.slice(at, at + DIGITS), 36);
}
