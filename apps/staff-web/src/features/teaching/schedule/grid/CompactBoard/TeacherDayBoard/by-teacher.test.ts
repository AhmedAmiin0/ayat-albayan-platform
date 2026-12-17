import { describe, expect, it } from 'vitest';
import { byTeacher } from './by-teacher';

const ABRAR = { id: 't-abrar', display_name_ar: 'أبرار' };
const NOUR = { id: 't-nour', display_name_ar: 'نور', display_name_en: 'Nour' };
const at = (id: string, teacher: typeof ABRAR) => ({ id, teacher });

describe('byTeacher (the compact day rows)', () => {
  it('gives each teacher one row, teachers by name and lessons in the order given', () => {
    const rows = byTeacher([at('a', NOUR), at('b', ABRAR), at('c', NOUR)]);
    expect(rows.map((r) => [r.teacher.id, r.lessons.map((l) => l.id)])).toEqual([
      ['t-abrar', ['b']],
      ['t-nour', ['a', 'c']],
    ]);
  });

  it('gives no row on a day without lessons', () => {
    expect(byTeacher([])).toEqual([]);
  });
});
