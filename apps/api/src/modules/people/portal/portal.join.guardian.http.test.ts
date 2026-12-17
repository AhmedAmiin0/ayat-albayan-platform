import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { L1, lessonRow, portalApp, S1, S2 } from './portal.fakes';

type App = Awaited<ReturnType<typeof portalApp>>;
const PLATFORM = { display_name_ar: 'أبرار', display_name_en: null, meeting_mode: 'platform' };
const joinOf = (student: string) => `/portal/students/${student}/lessons/${L1}/join`;
const admittedAs = (role: string): unknown => expect.objectContaining({ role });

// docs/73: a guardian watches the lesson; the student (or an adult student) takes part as a guest.
describe('POST /portal/students/:id/lessons/:lessonId/join: who joins as what', () => {
  let t: App;
  beforeAll(async () => {
    t = await portalApp();
    const values = await t.lessons.readSettings();
    t.lessons.readSettings.mockResolvedValue({ ...values, family_meetings_in_app: true });
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-27T15:55:00.000Z'));
    t.lessons.one.mockResolvedValue(lessonRow({ teacher: PLATFORM }));
  });

  it("a guardian login is admitted as guardian under its own login, not the student's link", async () => {
    expect((await t.call('POST', joinOf(S1), 'guardianA')).statusCode).toBe(200);
    expect(t.admission.admit).toHaveBeenCalledWith(
      expect.objectContaining({ role: 'guardian', principal: { userId: 'g-a' } }),
      expect.any(Date),
    );
    expect(t.classroom.lessonLinkId).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('the student login stays a guest', async () => {
    expect((await t.call('POST', joinOf(S1), 'student1')).statusCode).toBe(200);
    expect(t.admission.admit).toHaveBeenCalledWith(admittedAs('guest'), expect.any(Date));
    vi.useRealTimers();
  });

  it('an adult student who is their own contact stays a guest', async () => {
    t.classroom.student.mockResolvedValueOnce({ id: S2, name: 'يوسف' });
    expect((await t.call('POST', joinOf(S2), 'adult')).statusCode).toBe(200);
    expect(t.admission.admit).toHaveBeenCalledWith(admittedAs('guest'), expect.any(Date));
    vi.useRealTimers();
  });
});
