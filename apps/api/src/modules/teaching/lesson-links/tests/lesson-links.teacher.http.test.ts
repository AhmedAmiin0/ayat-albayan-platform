import { DEFAULT_JOIN_WINDOW } from '@ab/schedule';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PERMISSION_RESOLVER,
  systemResolver,
  TOKEN_VERIFIER,
  type TokenVerifier,
} from '@/common/auth/auth.guard';
import type { PermissionResolver } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { featureRoot } from '@/common/infra/test-root';
import { TeachersRepo } from '@/modules/people/teachers';
import { TEACHER_LINK_CONFIG } from '@/modules/reporting/reports';
import { joinExpiry, signTeacherJoin } from '@/modules/teaching/lesson-links/join-token';
import type { JoinLesson } from '@/modules/teaching/lesson-links/join-target';
import { LessonLinksModule } from '@/modules/teaching/lesson-links/lesson-links.module';
import { LessonLinksRepo } from '@/modules/teaching/lesson-links/lesson-links.repo';
import { LessonLinksSettings } from '@/modules/teaching/lesson-links/lesson-links.settings';
import { RoomOpeningSettings } from '@/modules/teaching/lesson-links/targets';

const SECRET = 's'.repeat(40);
const LESSON = '00000000-0000-4000-8000-0000000000d1';
const T = '00000000-0000-4000-8000-0000000000b1';
const NOW = Date.now();
const inMinutes = (n: number): string => new Date(NOW + n * 60_000).toISOString();
const ENDS = inMinutes(60);
const USERS: Record<string, AuthUser> = {
  teacher: { id: 'p0000000-0000-4000-8000-000000000001', email: null, role: 'teacher' },
  other: { id: 'p0000000-0000-4000-8000-000000000002', email: null, role: 'teacher' },
  tester: { id: 'p0000000-0000-4000-8000-000000000004', email: null, role: 'teacher' },
  guardian: { id: 'p0000000-0000-4000-8000-000000000003', email: null, role: 'guardian' },
};
const verify: TokenVerifier = async (token) => USERS[token] ?? Promise.reject(new Error('bad'));
/** The guard learns of a test login from the resolver, as from profiles.is_test. */
const resolver: PermissionResolver = Object.assign((user: AuthUser) => systemResolver(user), {
  isTest: async (user: AuthUser) => user.id === USERS.tester?.id,
});
const row = (over: Partial<JoinLesson> = {}): JoinLesson => ({
  id: LESSON,
  teacher_id: T,
  status: 'scheduled',
  ends_at: ENDS,
  meeting_link: 'https://meet.google.com/abc-defg-hij',
  meeting_mode: 'static',
  ...over,
});
const token = signTeacherJoin(SECRET, { lessonId: LESSON, teacherId: T, exp: joinExpiry(ENDS) });
const url = (t = token) => `/teacher/join-links/${t}`;

describe('GET /teacher/join-links/:token (the staff app)', () => {
  let app: NestFastifyApplication;
  const repo = { joinLesson: vi.fn(), roomTimes: vi.fn() };
  const teachers = { idByProfile: vi.fn() };
  const get = (who: string | null, path = url()) =>
    app.inject({
      method: 'GET',
      url: path,
      headers: who ? { authorization: `Bearer ${who}` } : {},
    });
  beforeAll(async () => {
    vi.stubEnv('WEB_ORIGIN', 'https://app.ayatalbayan.com,https://family.ayatalbayan.com');
    const mod = await Test.createTestingModule({ imports: [featureRoot(LessonLinksModule)] })
      .overrideProvider(PERMISSION_RESOLVER)
      .useValue(resolver)
      .overrideProvider(TOKEN_VERIFIER)
      .useValue(verify)
      .overrideProvider(TEACHER_LINK_CONFIG)
      .useValue({ secret: SECRET })
      .overrideProvider(LessonLinksRepo)
      .useValue(repo)
      .overrideProvider(LessonLinksSettings)
      .useValue({ read: async () => ({ meeting_link_auto: false }) })
      .overrideProvider(TeachersRepo)
      .useValue(teachers)
      .overrideProvider(RoomOpeningSettings)
      .useValue({ read: async () => DEFAULT_JOIN_WINDOW })
      .compile();
    app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });
  afterAll(async () => {
    vi.unstubAllEnvs();
    await app.close();
  });
  beforeEach(() => {
    repo.joinLesson.mockResolvedValue(row());
    repo.roomTimes.mockResolvedValue({ starts_at: new Date().toISOString(), ends_at: ENDS });
    teachers.idByProfile.mockImplementation(async (id: string) =>
      id === USERS.teacher?.id ? T : 'tX',
    );
  });

  it("200 the lesson's own meeting link for a lesson held elsewhere", async () => {
    const res = await get('teacher');
    expect([res.statusCode, res.json()]).toEqual([
      200,
      { where: 'external', lesson_id: LESSON, url: 'https://meet.google.com/abc-defg-hij' },
    ]);
  });

  it('200 our classroom, no url, for a lesson held on the platform', async () => {
    repo.joinLesson.mockResolvedValue(row({ meeting_mode: 'platform' }));
    const room = { where: 'classroom', lesson_id: LESSON, url: null };
    expect((await get('teacher')).json()).toEqual(room);
  });

  it('200 the classroom page, outside the app, while the room is not open yet', async () => {
    repo.joinLesson.mockResolvedValue(row({ meeting_mode: 'platform' }));
    const [opens_at, starts_at] = [inMinutes(25), inMinutes(40)];
    repo.roomTimes.mockResolvedValue({ starts_at, ends_at: ENDS });
    const url = `https://app.ayatalbayan.com/classroom/${LESSON}`;
    const early = { where: 'external', lesson_id: LESSON, url, opens_at };
    expect((await get('teacher')).json()).toEqual(early);
  });

  it('200 our classroom at any hour for a test login', async () => {
    repo.joinLesson.mockResolvedValue(row({ meeting_mode: 'platform' }));
    repo.roomTimes.mockResolvedValue({ starts_at: inMinutes(40), ends_at: ENDS });
    teachers.idByProfile.mockResolvedValue(T);
    expect((await get('tester')).json()).toMatchObject({ where: 'classroom' });
  });

  it('200 the meeting page for a meeting link, asked by an app that knows no meetings', async () => {
    const meeting = 'm'.repeat(43);
    const res = await get('teacher', url(`${meeting}.meeting`));
    const page = `https://app.ayatalbayan.com/m/${meeting}`;
    expect([res.statusCode, res.json()]).toMatchObject([200, { where: 'external', url: page }]);
    expect((await get('guardian', url(`${meeting}.meeting`))).statusCode).toBe(403);
  });

  it('the same 404 for a foreign, forged, unknown or cancelled lesson', async () => {
    const forged = signTeacherJoin('x'.repeat(40), { lessonId: LESSON, teacherId: T, exp: 4e9 });
    expect((await get('other')).statusCode).toBe(404);
    expect((await get('teacher', url(forged))).statusCode).toBe(404);
    repo.joinLesson.mockResolvedValueOnce(null);
    expect((await get('teacher')).statusCode).toBe(404);
    repo.joinLesson.mockResolvedValueOnce(row({ status: 'cancelled_by_teacher' }));
    const gone = await get('teacher');
    expect([gone.statusCode, gone.json().code]).toEqual([404, 'join_link_not_found']);
  });

  it('400 for a token of the wrong shape, 403 for a guardian, 401 without a login', async () => {
    expect((await get('teacher', url('no-signature-here'))).statusCode).toBe(400);
    expect((await get('guardian')).statusCode).toBe(403);
    expect((await get(null)).statusCode).toBe(401);
  });
});
