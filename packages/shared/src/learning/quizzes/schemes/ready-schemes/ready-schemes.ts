import { toQuarters } from '../../points';
import { DEFAULT_STEPS } from '../grade-steps';
import {
  ALERTED,
  byTeacher,
  HELPED,
  memoryPart,
  MISTAKE,
  performancePart,
  PROMPTED,
  TAJWEED,
  tajweedPart,
  wholePart,
} from '../ready-kinds';
import type { ReadySchemeKey } from './ready-schemes.schemas';
import type { ReadyScheme } from './ready-schemes.types';

const USUAL = { lose_after: null, pass_pct: 80, steps: DEFAULT_STEPS, fail_word_shown: false };

/** What an academy starts with; every row is its own to edit from then on. */
export const READY_SCHEMES: readonly ReadyScheme[] = [
  {
    key: 'basic',
    names: { ar: 'الأساسي', en: 'Basic' },
    needs: null,
    body: { ...USUAL, parts: [wholePart(100)], kinds: [MISTAKE, HELPED] },
  },
  {
    key: 'quran_basic',
    names: { ar: 'أساسي الحفظ', en: 'Basic memorisation' },
    needs: 'quran',
    body: {
      ...USUAL,
      parts: [memoryPart(100)],
      kinds: [PROMPTED, { ...ALERTED, free: 1 }, TAJWEED],
    },
  },
  {
    key: 'quran_tajweed',
    names: { ar: 'الحفظ والتجويد', en: 'Memorisation and tajweed' },
    needs: 'quran',
    body: {
      ...USUAL,
      parts: [memoryPart(90), tajweedPart(10)],
      kinds: [PROMPTED, ALERTED, { ...TAJWEED, part: 'tajweed', cost: toQuarters(1) }],
    },
  },
  {
    key: 'quran_four_places',
    names: { ar: 'أربعة مواضع', en: 'Four places' },
    needs: 'quran',
    body: {
      ...USUAL,
      parts: [memoryPart(80), byTeacher(performancePart(10)), byTeacher(tajweedPart(10))],
      kinds: [PROMPTED, ALERTED],
      lose_after: { kind: 'prompted', count: 3 },
    },
  },
  {
    key: 'quran_young',
    names: { ar: 'الصغار', en: 'Young learners' },
    needs: 'quran',
    body: {
      ...USUAL,
      parts: [memoryPart(100)],
      kinds: [
        { ...PROMPTED, cost: toQuarters(1), free: 3 },
        { ...ALERTED, cost: 0 },
      ],
      pass_pct: null,
    },
  },
];

export function readyScheme(key: ReadySchemeKey): ReadyScheme {
  const scheme = READY_SCHEMES.find((one) => one.key === key);
  if (scheme === undefined) throw new RangeError(`no ready scheme: ${key}`);
  return scheme;
}
