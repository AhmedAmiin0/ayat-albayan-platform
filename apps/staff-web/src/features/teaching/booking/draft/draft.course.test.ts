import { describe, expect, it } from 'vitest';
import { courseParts } from './draft.course';

const COURSE = { perWeek: null, lessonsTotal: 12, package: null, startsOn: '2026-10-03' };
const SUB = 'e0000000-0000-4000-8000-0000000000a1';

describe('courseParts: the course fields of the booking body', () => {
  it('a custom count sends the placeholder size, no package of its own', () => {
    expect(courseParts(COURSE)).toEqual({ package: '8' });
  });

  it('the admin names the package it books: no invoice, ends on its last lesson', () => {
    expect(courseParts({ ...COURSE, package: '12', subscriptionId: SUB })).toEqual({
      package: '12',
      subscriptionId: SUB,
    });
  });
});
