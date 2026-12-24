import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PERMISSION_RESOLVER, systemResolver, TOKEN_VERIFIER, type TokenVerifier } from '@/common/auth/auth.guard';
import type { PermissionResolver } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { bookingRoot } from '@/modules/teaching/booking/booking-root.fakes';
import { CourseDraftRepo } from '@/modules/teaching/booking/sales/course-draft/course-draft.repo';
import { SalesCourseRepo } from '@/modules/teaching/booking/sales/course/sales-course.repo';

// GET /booking/course: the assistant wizard's view for staff who book, any student, no hold.

const S1 = 'c0000000-0000-4000-8000-000000000001';
const BOOKER = 'd1000000-0000-4000-8000-00000000000d';
const USERS: Record<string, AuthUser> = {
  admin: { id: 'ad000000-0000-4000-8000-0000000000ad', email: null, role: 'admin' },
  booker: { id: BOOKER, email: null, role: 'assistant' },
  sales: { id: 'b1000000-0000-4000-8000-00000000000b', email: null, role: 'sales' },
};
const verify: TokenVerifier = async (token) => {
  const user = USERS[token];
  if (!user) throw new Error('bad token');
  return user;
};
/** A custom role holding booking.write only. */
const resolver: PermissionResolver = async (user) =>
  user.id === BOOKER ? ['booking.write'] : systemResolver(user);
const SUB = { id: 'e1000000-0000-4000-8000-000000000001', package: null, duration: 45, lessons_total: 10, starts_on: '2026-10-19' };
const STUDENT = { id: S1, code: 'AB-0001', name: 'S', tz: 'Asia/Riyadh', program: 'quran', teacher_gender_pref: null, teacher_id: null };
const SAVED = '2026-10-18T07:00:00.000Z';

describe('GET /booking/course — staff who book see the wizard view', () => {
  let app: NestFastifyApplication;
  const course = {
    student: vi.fn(),
    subscription: vi.fn(),
    rules: vi.fn(),
    courseRules: vi.fn(),
    subscriptionBooked: vi.fn(),
  };
  const drafts = { held: vi.fn(), get: vi.fn(), status: vi.fn() };
  const view = (token: string, id = S1) =>
    app.inject({ method: 'GET', url: `/booking/course?studentId=${id}`, headers: { authorization: `Bearer ${token}` } });

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [bookingRoot()] })
      .overrideProvider(PERMISSION_RESOLVER).useValue(resolver)
      .overrideProvider(TOKEN_VERIFIER).useValue(verify)
      .overrideProvider(SalesCourseRepo).useValue(course)
      .overrideProvider(CourseDraftRepo).useValue(drafts)
      .compile();
    app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  }, 60_000);
  afterAll(() => app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    course.student.mockResolvedValue(STUDENT);
    course.subscription.mockResolvedValue(SUB);
    course.rules.mockResolvedValue([]);
    course.courseRules.mockResolvedValue([]);
    course.subscriptionBooked.mockResolvedValue(false);
    drafts.held.mockResolvedValue(true);
    drafts.get.mockResolvedValue(null);
    drafts.status.mockResolvedValue('active');
  });

  it('a custom count is not blocked, and an admin is never held (books at once)', async () => {
    const res = await view('admin');
    expect(res.statusCode).toBe(200);
    const open = { subscription: SUB, perWeek: null, blocked: null, hold: false };
    expect(res.json()).toMatchObject(open);
    expect((await view('booker')).statusCode).toBe(200);
  });

  it('only an active package is read (none: subscription_required); a booked one course_exists', async () => {
    course.subscription.mockResolvedValue(null);
    expect((await view('admin')).json().blocked).toBe('subscription_required');
    expect(course.subscription).toHaveBeenCalledWith(S1, undefined, ['active']);
    course.subscription.mockResolvedValue(SUB);
    course.subscriptionBooked.mockResolvedValue(true);
    expect((await view('admin')).json().blocked).toBe('course_exists');
  });

  it('an assistant’s saved draft prefills the picks; the view still holds nothing', async () => {
    const request = {
      kind: 'package', package: '8', studentIds: [S1], teacherId: 'a0000000-0000-4000-8000-000000000001',
      byday: [5, 6], startTimeLocal: '09:00', tz: 'Asia/Riyadh', durationMin: 45, startsOn: '2026-11-06',
    };
    drafts.get.mockResolvedValue({ subscriptionId: SUB.id, request, savedBy: 'x', savedAt: SAVED });
    const body = (await view('admin')).json();
    expect(body).toMatchObject({ hold: false, draft: { saved_at: SAVED }, previous: { startsOn: '2026-11-06' } });
  });

  it('403 without booking.write (the assistant uses her own route); 400 a bad id', async () => {
    expect((await view('sales')).statusCode).toBe(403);
    expect((await view('admin', 'x')).statusCode).toBe(400);
  });
});
