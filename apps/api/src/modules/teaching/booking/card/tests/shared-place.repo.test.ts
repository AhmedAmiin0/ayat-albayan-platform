import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { SharedPlaceRepo } from '@/modules/teaching/booking/card/shared-place.repo';

const ASK = { studentId: 's1', subscriptionId: 'p1' };
const place = (student_id: string, counted = true) => ({ student_id, counted });
const weekly = (over: object = {}) => ({
  ...{ subscription_id: 'p-other', tz: 'Asia/Riyadh', byday: [3], start_time_local: '18:30:00' },
  ...{ ends_on: null, package: '8', sub: { student_id: 's-other' } },
  ...{ counted_on: 'package', places: [place('s-other'), place('s1')] },
  teacher: { display_name_ar: 'فاطمة' },
  ...over,
});
const ahead = (id: string, at: string, over: object = {}) => ({
  counted: true,
  lesson: { id, starts_at: at, status: 'scheduled', rule: weekly() },
  ...over,
});
const read = (rules: object[], lessons: object[]) =>
  new SharedPlaceRepo(
    fakeDb({
      schedule_rule_students: [{ data: rules }],
      lesson_students: [{ data: lessons }],
    }).db,
  ).read(ASK);

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2027-01-20T10:00:00Z'), toFake: ['Date'] });
});
afterEach(() => vi.useRealTimers());

describe('SharedPlaceRepo.read', () => {
  it('one course of two weekly rules: its days together, its lessons by time', async () => {
    const rules = [weekly(), weekly({ byday: [1], start_time_local: '17:00:00' })];
    const shared = await read(
      rules.map((rule) => ({ counted: true, rule })),
      [ahead('b', '2027-01-27T15:30:00Z'), ahead('a', '2027-01-25T14:00:00Z')],
    );
    expect(shared).toEqual({
      toBook: null,
      courses: [
        {
          ...{ teacherName: 'فاطمة', tz: 'Asia/Riyadh' },
          days: [
            { weekday: 1, startTimeLocal: '17:00' },
            { weekday: 3, startTimeLocal: '18:30' },
          ],
        },
      ],
      upcoming: [
        { id: 'a', startsAt: '2027-01-25T14:00:00Z', status: 'scheduled' },
        { id: 'b', startsAt: '2027-01-27T15:30:00Z', status: 'scheduled' },
      ],
    });
  });

  it('a free place on a rule without a package is shown too', async () => {
    const rule = (counted: boolean) => weekly({ sub: null, places: [place('s1', counted)] });
    expect((await read([{ rule: rule(false) }], []))?.courses).toHaveLength(1);
    expect(await read([{ rule: rule(true) }], [])).toBeNull();
  });

  it('one lesson of a rule without a package: shared while the student is not on the rule', async () => {
    const guest = { subscription_id: null, sub: null, places: [place('s-other')] };
    const at = { id: 'a', starts_at: '2027-01-25T14:00:00Z', status: 'scheduled' };
    const on = (rule: object) => [{ counted: true, lesson: { ...at, rule: weekly(rule) } }];
    expect((await read([], on(guest)))?.upcoming).toHaveLength(1);
    expect(await read([], on({ ...guest, counted_on: 'seat' }))).toBeNull();
    expect(await read([], on({ subscription_id: null, sub: null }))).toBeNull();
  });

  it('the weekly place decides whose lesson it is, not what one lesson of it counts', async () => {
    const at = { id: 'a', starts_at: '2027-01-25T14:00:00Z', status: 'scheduled' };
    const on = (lesson: boolean, rule: boolean) => {
      const places = [place('s1', rule), place('s-other')];
      return [{ counted: lesson, lesson: { ...at, rule: weekly({ sub: null, places }) } }];
    };
    expect((await read([], on(true, false)))?.upcoming.map((l) => l.id)).toEqual(['a']);
    expect(await read([], on(false, true))).toBeNull();
  });

  it('the own course, a trial and a rule that ended are not shared ones', async () => {
    const own = weekly({ sub: { student_id: 's1' } });
    const over = [own, weekly({ package: 'trial' }), weekly({ ends_on: '2027-01-19' })];
    const places = over.map((rule) => ({ counted: true, rule }));
    const lesson = { id: 'x', starts_at: '2027-01-25T14:00:00Z', status: 'scheduled', rule: own };
    const single = { ...lesson, rule: null };
    const lessons = [lesson, single].map((l) => ({ counted: true, lesson: l }));
    expect(await read(places, lessons)).toBeNull();
  });
});
