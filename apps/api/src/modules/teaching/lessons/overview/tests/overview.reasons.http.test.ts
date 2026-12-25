import { SETTING_DEFAULTS } from '@ab/settings';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/common/auth/verify-token';
import { TimeOffReasons } from '@/modules/people/teachers';
import { TEACHER_ID } from '@/modules/teaching/lessons/lessons.fakes';
import { OverviewService } from '@/modules/teaching/lessons/overview/overview.service';
import { lessonsApp } from '@/modules/teaching/lessons/test-app';

const DAY = 'from=2026-10-04T00:00:00%2B03:00&to=2026-10-05T00:00:00%2B03:00';
const WINDOW = { from: new Date('2026-10-03T21:00:00Z'), to: new Date('2026-10-04T21:00:00Z') };
const TYPED = 'سفر';
const ABRAR = {
  ...{ id: TEACHER_ID, display_name_ar: 'أبرار', display_name_en: null, gender: 'female' },
  ...{ programs: ['quran'], tz: 'Africa/Cairo', meeting_link: null, max_students: 12 },
  status: 'active',
};
const DAYS = {
  ...{ id: '8b3e4d0a-2f2c-4e0a-9c73-4c8d2b8f1a33', teacher_id: TEACHER_ID, reason: TYPED },
  ...{ starts_at: '2026-10-04T00:00:00Z', ends_at: '2026-10-05T00:00:00Z' },
};
const SALES: AuthUser = { id: 's1', email: null, role: 'sales', permissions: ['lessons.read'] };

describe('GET /lessons/overview: the days off on the schedule (docs/81 §5.11)', () => {
  let h: Awaited<ReturnType<typeof lessonsApp>>;
  const part = (on: boolean) =>
    h.settings.all.mockResolvedValue({ ...SETTING_DEFAULTS, hr_leave_lessons_enabled: on });

  beforeAll(async () => {
    h = await lessonsApp();
  });
  afterAll(() => h.app.close());
  beforeEach(() => {
    h.reset();
    h.overview.teachers.mockResolvedValue([ABRAR]);
    h.overview.timeOff.mockResolvedValue([DAYS]);
  });

  it('the office reads the typed reason', async () => {
    part(true);
    const res = await h.call({ method: 'GET', url: `/lessons/overview?${DAY}` });
    expect(res.json().teachers[0].time_off).toMatchObject([{ id: DAYS.id, reason: TYPED }]);
  });

  it.each([
    [true, null],
    [false, TYPED],
  ])('who may only read lessons, the part %s: the days, and the reason %s', async (on, reason) => {
    part(on);
    const service = h.app.get(OverviewService, { strict: false });
    const overview = await service.overview(WINDOW, SALES);
    expect(overview.teachers[0]?.time_off).toEqual([
      expect.objectContaining({ id: DAYS.id, reason, starts_at: '2026-10-04T00:00:00.000Z' }),
    ]);
  });

  it('asks the one rule the list of days off asks', async () => {
    const readBy = vi.spyOn(h.app.get(TimeOffReasons, { strict: false }), 'readBy');
    await h.call({ method: 'GET', url: `/lessons/overview?${DAY}` });
    expect(readBy).toHaveBeenCalledWith(expect.objectContaining({ role: 'admin' }), [DAYS]);
  });
});
