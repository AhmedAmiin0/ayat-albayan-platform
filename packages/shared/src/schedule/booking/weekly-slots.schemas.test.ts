import { describe, expect, it } from 'vitest';
import { bookingRoutes, salesBookingRoutes } from './booking.routes';
import { weeklySlotsQuerySchema, weeklySlotsResponseSchema } from './weekly-slots.schemas';

const TEACHER = '11111111-1111-4111-8111-111111111111';
const STUDENT = '22222222-2222-4222-8222-222222222222';
const QUERY = {
  teacherId: TEACHER,
  durationMin: '45',
  studentIds: STUDENT,
  tz: 'Asia/Riyadh',
  from: '2026-12-20',
  weeks: '4',
};
const issueAt = (query: object) =>
  weeklySlotsQuerySchema.safeParse(query).error?.issues.map((i) => i.path.join('.'));

describe('GET weekly-slots query (docs/75)', () => {
  it('reads the grid fields, the zone, the first day and the weeks from strings', () => {
    const query = { ...QUERY, stepMin: '30', excludeCourse: STUDENT };
    expect(weeklySlotsQuerySchema.parse(query)).toEqual({
      teacherId: TEACHER,
      durationMin: 45,
      studentIds: [STUDENT],
      stepMin: 30,
      excludeCourse: STUDENT,
      tz: 'Asia/Riyadh',
      from: '2026-12-20',
      weeks: 4,
    });
  });

  it('takes 1 to 28 weeks: 0, 29 and 2.5 are refused', () => {
    expect(weeklySlotsQuerySchema.parse({ ...QUERY, weeks: '1' }).weeks).toBe(1);
    expect(weeklySlotsQuerySchema.parse({ ...QUERY, weeks: '28' }).weeks).toBe(28);
    for (const weeks of ['0', '29', '2.5']) expect(issueAt({ ...QUERY, weeks })).toEqual(['weeks']);
  });

  it('steps of 30 to 180 minutes: at most 28 × 7 × 48 = 9,408 starts are checked', () => {
    expect(weeklySlotsQuerySchema.parse({ ...QUERY, stepMin: '30' }).stepMin).toBe(30);
    expect(weeklySlotsQuerySchema.parse({ ...QUERY, stepMin: '180' }).stepMin).toBe(180);
    for (const stepMin of ['5', '29', '181']) {
      expect(issueAt({ ...QUERY, stepMin })).toEqual(['stepMin']);
    }
  });

  it('excludeCourse needs the course’s student: without studentIds it is refused', () => {
    expect(issueAt({ ...QUERY, studentIds: undefined, excludeCourse: STUDENT })).toEqual([
      'studentIds',
    ]);
    expect(issueAt({ ...QUERY, studentIds: undefined })).toBeUndefined();
  });

  it('refuses an unknown zone, a date with a time and a missing first day', () => {
    expect(issueAt({ ...QUERY, tz: 'Mars/Base' })).toEqual(['tz']);
    expect(issueAt({ ...QUERY, from: '2026-12-20T10:00:00Z' })).toEqual(['from']);
    expect(issueAt({ ...QUERY, from: undefined })).toEqual(['from']);
  });

  it('drops the single-lesson fields of GET slots', () => {
    const parsed = weeklySlotsQuerySchema.parse({ ...QUERY, excludeLessonId: STUDENT });
    expect(parsed).not.toHaveProperty('excludeLessonId');
  });

  it('is the query of both weekly routes', () => {
    expect(bookingRoutes.weeklySlots.query).toBe(weeklySlotsQuerySchema);
    expect(salesBookingRoutes.weeklySlots.path).toBe('/sales/booking/weekly-slots');
  });
});

describe('GET weekly-slots answer', () => {
  const ANSWER = {
    server_now: '2026-12-18T08:00:00.000Z',
    from: '2026-12-20',
    to: '2027-01-17',
    teacher_tz: 'Africa/Cairo',
    step_min: 30,
    days: [
      {
        weekday: 0,
        times: [
          { time: '17:00', busy: [] },
          { time: '17:30', busy: [{ date: '2026-12-27', kinds: ['teacher_busy', 'time_off'] }] },
        ],
      },
    ],
  };

  it('carries free times (busy []) and busy dates with their reasons', () => {
    expect(weeklySlotsResponseSchema.parse(ANSWER)).toEqual(ANSWER);
  });

  it('refuses a busy date without a reason, a weekday past Saturday and a 24:00 start', () => {
    const day = ANSWER.days[0];
    const bad = [
      { ...day, times: [{ time: '17:00', busy: [{ date: '2026-12-27', kinds: [] }] }] },
      { ...day, weekday: 7 },
      { ...day, times: [{ time: '24:00', busy: [] }] },
    ];
    for (const one of bad) {
      expect(weeklySlotsResponseSchema.safeParse({ ...ANSWER, days: [one] }).success).toBe(false);
    }
  });
});
