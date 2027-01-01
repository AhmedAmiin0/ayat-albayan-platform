import { describe, expect, it } from 'vitest';
import { stacked, stackedGirls } from './stacked-rows';

const CELLS = ['name', 'status', 'code', 'program', 'teacher', 'guardian', 'actions'] as const;

/** The cells of a row as a narrow screen shows them, first to last. */
const shown = (places: typeof stacked) => {
  const place = (cell: (typeof CELLS)[number]) =>
    Number(/max-sm:order-(\d)/.exec(places[cell])?.[1]);
  return [...CELLS].sort((a, b) => place(a) - place(b));
};

describe('a student’s row on a narrow screen (docs/07 §6)', () => {
  it('the usual row ends with the guardian and the chat beside them', () => {
    expect(shown(stacked)).toEqual([
      'name',
      'status',
      'code',
      'program',
      'teacher',
      'guardian',
      'actions',
    ]);
  });

  it('a girl who needs a woman: the act under her name, the chat at its end (R-OPEN-02)', () => {
    expect(shown(stackedGirls).slice(0, 4)).toEqual(['name', 'status', 'teacher', 'actions']);
    expect(stackedGirls.actions).toContain('max-sm:ms-auto');
    expect(new Set(shown(stackedGirls)).size).toBe(CELLS.length);
  });

  it('her name leaves room for the longest status, and the act starts a line of its own', () => {
    const least = (cell: 'name' | 'teacher') =>
      Number(/flex-\[1_1_(\d+)%\]/.exec(stackedGirls[cell])?.[1]);
    expect(least('name')).toBeLessThanOrEqual(30);
    expect(stackedGirls.status).not.toContain('basis');
    expect(least('teacher')).toBe(50);
  });
});
