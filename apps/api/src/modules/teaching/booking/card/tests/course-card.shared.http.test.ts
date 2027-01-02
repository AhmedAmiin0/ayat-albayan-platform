import { NotFoundException } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { profileApp, S1, SUB_ID } from '@/modules/teaching/booking/profile/profile-course.fakes';

// R-SCH-13: the card of a student with a place on another student's weekly course.
const lesson = (day: string) => ({
  ...{ id: `l${day}`, startsAt: `2026-11-${day}T14:00:00Z`, status: 'scheduled' },
});
const COURSE = { teacherName: 'فاطمة', days: [{ weekday: 1, startTimeLocal: '17:00' }], tz: 'UTC' };
const OWN = {
  ...{ subscriptionId: SUB_ID, teacherId: 't1', days: [], tz: 'Asia/Riyadh' },
  ...{ endsOn: '2026-11-23', lessonsTotal: 8 },
};

describe('GET /students/:id/course-card, a shared course', () => {
  let t: Awaited<ReturnType<typeof profileApp>>;
  beforeAll(async () => {
    t = await profileApp();
  }, 60_000);
  afterAll(() => t.app.close());
  beforeEach(() => {
    t.reset();
    t.m.views.booked.mockResolvedValue({ student: {}, course: null });
    t.m.repo.upcoming.mockResolvedValue([]);
    t.m.shared.read.mockResolvedValue({
      ...{ toBook: 2, courses: [COURSE], upcoming: [lesson('18'), lesson('25')] },
    });
  });
  const read = async () => (await t.get('admin', `/students/${S1}/course-card`)).json();

  it('the days, the teacher, the next lessons and the 2 without a date', async () => {
    expect(await read()).toMatchObject({
      ...{ course: null, shared: { toBook: 2, courses: [COURSE] } },
      upcoming: [lesson('18'), lesson('25')],
    });
    expect(t.m.shared.read).toHaveBeenCalledWith({ studentId: S1, subscriptionId: SUB_ID });
  });

  it('with an own course too: one list of lessons by time, and what is left of both', async () => {
    t.m.views.booked.mockResolvedValue({ student: {}, course: OWN });
    const own = { id: 'own', status: 'confirmed', starts_at: '2026-11-20T14:00:00Z' };
    t.m.repo.upcoming.mockResolvedValue([own]);
    const card = await read();
    expect(card.upcoming.map((l: { id: string }) => l.id)).toEqual(['l18', 'own', 'l25']);
    expect(card.course.unbooked).toBe(2);
  });

  it('only a free place: the own numbers stay', async () => {
    t.m.views.booked.mockResolvedValue({ student: {}, course: OWN });
    t.m.shared.read.mockResolvedValue({ toBook: null, courses: [COURSE], upcoming: [] });
    expect((await read()).course.unbooked).toBe(8);
  });

  it('a student without a package still sees the lessons they are on', async () => {
    t.m.repo.currentSubscription.mockRejectedValue(new NotFoundException());
    const free = { toBook: null, courses: [COURSE], upcoming: [lesson('18')] };
    t.m.shared.read.mockResolvedValue(free);
    const shown = { shared: { courses: [COURSE] }, upcoming: [lesson('18')] };
    expect(await read()).toMatchObject({ subscriptionId: null, package: null, ...shown });
  });

  it('no place on another course: the card says nothing of it', async () => {
    t.m.shared.read.mockResolvedValue(null);
    expect(await read()).not.toHaveProperty('shared');
  });
});
