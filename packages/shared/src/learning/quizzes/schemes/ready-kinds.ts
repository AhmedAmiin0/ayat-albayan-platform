import { toQuarters } from '../points';
import type { SchemeKind, SchemePart } from './scheme.schemas';

const part = (key: string, names: SchemePart['names'], points: number): SchemePart => ({
  key,
  names,
  out_of: toQuarters(points),
  by: 'taps',
});

export const wholePart = (points: number): SchemePart =>
  part('whole', { ar: 'الدرجة', en: 'Mark' }, points);

export const memoryPart = (points: number): SchemePart =>
  part('memory', { ar: 'الحفظ', en: 'Memorisation' }, points);

export const tajweedPart = (points: number): SchemePart =>
  part('tajweed', { ar: 'التجويد', en: 'Tajweed' }, points);

export const performancePart = (points: number): SchemePart =>
  part('performance', { ar: 'الأداء', en: 'Performance' }, points);

export const byTeacher = (one: SchemePart): SchemePart => ({ ...one, by: 'teacher' });

const PLAIN = { part: 'memory', free: 0, free_per: 'exam' } as const;
const STRONG = { tone: 'bad', line: 'solid' } as const;
const SOFT = { tone: 'neutral', line: 'dotted' } as const;

export const MISTAKE: SchemeKind = {
  ...PLAIN,
  ...STRONG,
  key: 'mistake',
  names: { ar: 'خطأ', en: 'Mistake' },
  sign: 'خ',
  part: 'whole',
  cost: toQuarters(2),
};

export const HELPED: SchemeKind = {
  ...PLAIN,
  ...SOFT,
  key: 'helped',
  names: { ar: 'بمساعدة', en: 'With help' },
  sign: 'م',
  part: 'whole',
  cost: toQuarters(1),
};

/** The examiner says the word. */
export const PROMPTED: SchemeKind = {
  ...PLAIN,
  ...STRONG,
  key: 'prompted',
  names: { ar: 'تلقين', en: 'Prompted' },
  sign: 'ل',
  cost: toQuarters(2),
};

/** The student repairs it alone after a sign from the examiner. */
export const ALERTED: SchemeKind = {
  ...PLAIN,
  ...SOFT,
  key: 'alerted',
  names: { ar: 'تنبيه', en: 'Alerted' },
  sign: 'ن',
  cost: toQuarters(1),
};

export const TAJWEED: SchemeKind = {
  ...PLAIN,
  key: 'tajweed',
  names: { ar: 'تجويد', en: 'Tajweed' },
  sign: 'ج',
  cost: toQuarters(0.5),
  tone: 'act',
  line: 'dashed',
};
