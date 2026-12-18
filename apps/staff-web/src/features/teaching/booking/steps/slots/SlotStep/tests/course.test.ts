import { describe, expect, it } from 'vitest';
import { emptyDraft } from '@/features/teaching/booking/draft/draft';
import {
  frameOf,
  planOfDraft,
  planPatch,
} from '@/features/teaching/booking/steps/slots/SlotStep/package-plan';

const COURSE = { perWeek: 2, lessonsTotal: 8, package: '8' as const, startsOn: '2026-10-20' };
const SUN_17 = '2026-10-04T14:00:00.000Z';
const WED_1930 = '2026-10-07T16:30:00.000Z';
const PREFILLED = [
  { at: SUN_17, weekday: 0, startTimeLocal: '17:00' },
  { at: WED_1930, weekday: 3, startTimeLocal: '19:30' },
];

describe('the course’s slot step (owner 2026-10-18)', () => {
  it('the course picks one up to its days a week from its opening day, N lessons', () => {
    const draft = { ...emptyDraft(), course: { ...COURSE, earliest: '2026-10-11' } };
    expect(frameOf(draft)).toEqual({
      tz: draft.tz,
      lessonsTotal: 8,
      perWeek: 2,
      earliest: '2026-10-11',
      opensOn: '2026-10-20',
      usual: null,
    });
  });

  it('the admin’s package picks up to its size’s days a week and ends on its N-th lesson', () => {
    expect(frameOf(emptyDraft())).toMatchObject({ lessonsTotal: 8, perWeek: 2, usual: null });
    expect(frameOf({ ...emptyDraft(), pkg: '16' })).toMatchObject({ lessonsTotal: 16, perWeek: 4 });
  });

  it('a continued course opens on its usual time: the first prefilled day’s', () => {
    const draft = { ...emptyDraft(), course: { ...COURSE, prefilled: PREFILLED } };
    expect(frameOf(draft).usual).toBe('17:00');
  });

  it('a plan becomes the draft’s picks; a course keeps the days’ own times', () => {
    const plan = { picks: [WED_1930, SUN_17], prefilled: PREFILLED };
    expect(planPatch(emptyDraft(), plan)).toEqual({ startsAt: SUN_17, extra: [WED_1930] });
    const draft = { ...emptyDraft(), course: COURSE };
    expect(planPatch(draft, plan)).toEqual({
      startsAt: SUN_17,
      extra: [WED_1930],
      course: { ...COURSE, prefilled: PREFILLED },
    });
    const course = { ...COURSE, prefilled: PREFILLED };
    const back = { ...draft, startsAt: SUN_17, extra: [WED_1930], course };
    expect(planOfDraft(back)).toEqual({ picks: [SUN_17, WED_1930], prefilled: PREFILLED });
  });

  it('an unfinished plan clears the picks', () => {
    expect(planPatch(emptyDraft(), { picks: [], prefilled: [] })).toEqual({
      startsAt: null,
      extra: [],
    });
  });
});
