import { ForbiddenException, Module } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { PERMISSION_RESOLVER, systemResolver, TOKEN_VERIFIER } from '@/common/auth/auth.guard';
import type { AuthUser } from '@/common/auth/verify-token';
import { featureRoot } from '@/common/infra/test-root';
import { CallSignal } from '@/common/push/dispatch/call-signal';
import { PushService } from '@/common/push/push.service';
import { fakeSettings } from '@/common/settings/settings.fakes';
import { SettingsService } from '@/common/settings/settings.service';
import { LessonRoleService } from '@/modules/teaching/classroom/join/lesson-role.service';
import { RoomHooks } from '@/modules/teaching/classroom/live/room-hooks';
import { LessonRingEnder } from '@/modules/teaching/classroom/live/lesson-call/ending/lesson-ring.ender';
import { PublicJoinLimit } from '@/modules/teaching/classroom/join/join-limit';
import { LessonCallAccess } from '@/modules/teaching/classroom/live/lesson-call/lesson-call.access';
import { LessonCallController } from '@/modules/teaching/classroom/live/lesson-call/lesson-call.controller';
import { LessonCallPush } from '@/modules/teaching/classroom/live/lesson-call/lesson-call.push';
import { LessonCallService } from '@/modules/teaching/classroom/live/lesson-call/lesson-call.service';
import { LessonCallSettings } from '@/modules/teaching/classroom/live/lesson-call/lesson-call.settings';
import { LessonRingPublicController } from '@/modules/teaching/classroom/live/lesson-call/lesson-ring.public.controller';
import { LessonCallRepo } from '@/modules/teaching/classroom/live/lesson-call/store/lesson-call.repo';
import { LessonRingRepo } from '@/modules/teaching/classroom/live/lesson-call/store/lesson-ring.repo';
import type {
  DayRing,
  RingRow,
} from '@/modules/teaching/classroom/live/lesson-call/store/ring-row.schemas';
import type { RoomPerson } from '@/modules/teaching/classroom/live/lesson-call/lesson-call.types';
import {
  aLesson,
  aRing,
  aStudent,
  GUARDIAN_PROFILE,
  STUDENT_ID,
  TEACHER_PROFILE,
} from './lesson-call.builder';

// HTTP harness of the ring routes (test-only): the real controllers, guards, services and route
// schemas; the repos, the classroom role check, the portal scope and the pushes are doubles.

const USERS: Record<string, AuthUser> = {
  teacher: { id: TEACHER_PROFILE, email: null, role: 'teacher' },
  stranger: { id: 'b0000000-0000-4000-8000-000000000009', email: null, role: 'teacher' },
  guardian: { id: GUARDIAN_PROFILE, email: null, role: 'guardian' },
};

@Module({
  controllers: [LessonCallController, LessonRingPublicController],
  providers: [
    ...[LessonCallSettings, LessonCallRepo, LessonRingRepo, LessonCallAccess, LessonCallPush],
    ...[LessonCallService, LessonRingEnder, LessonRoleService],
    RoomHooks,
    { provide: PublicJoinLimit, useFactory: () => new PublicJoinLimit() },
  ],
})
class LessonCallTestModule {}

export function doubles() {
  return {
    repo: {
      lesson: vi.fn(async () => aLesson().build()),
      student: vi.fn(async (_l: string, id: string) => (id === STUDENT_ID ? aStudent() : null)),
      inside: vi.fn(async (): Promise<RoomPerson[]> => []),
      today: vi.fn(async (): Promise<DayRing[]> => []),
      insert: vi.fn(async () => aRing().build()),
      participant: vi.fn(async () => null),
      ownStudent: vi.fn(
        async (who: string, id: string) => who === GUARDIAN_PROFILE && id === STUDENT_ID,
      ),
    },
    rings: {
      byToken: vi.fn(async (_i: { id: string; state: string }): Promise<RingRow | null> =>
        aRing().build(),
      ),
    },
    roles: {
      resolve: vi.fn(async (user: AuthUser) => {
        if (user.id !== TEACHER_PROFILE) throw new ForbiddenException();
        return { role: 'teacher' };
      }),
    },
    push: { notifyProfiles: vi.fn(async () => undefined) },
    signal: { cancel: vi.fn(async () => undefined) },
  };
}

export async function lessonCallApp(settings: Parameters<typeof fakeSettings>[0] = {}) {
  const d = doubles();
  const mod = await Test.createTestingModule({ imports: [featureRoot(LessonCallTestModule)] })
    .overrideProvider(PERMISSION_RESOLVER)
    .useValue(systemResolver)
    .overrideProvider(TOKEN_VERIFIER)
    .useValue(async (token: string) => {
      const user = USERS[token];
      if (!user) throw new Error('bad token');
      return user;
    })
    .overrideProvider(SettingsService)
    .useValue(fakeSettings({ lesson_call_enabled: true, ...settings }))
    .overrideProvider(LessonCallRepo)
    .useValue(d.repo)
    .overrideProvider(LessonRingRepo)
    .useValue(d.rings)
    .overrideProvider(LessonRoleService)
    .useValue(d.roles)
    .overrideProvider(PushService)
    .useValue(d.push)
    .overrideProvider(CallSignal)
    .useValue(d.signal)
    .compile();
  const app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  const call = (o: { method: 'GET' | 'POST'; url: string; token?: string; body?: object }) =>
    app.inject({
      method: o.method,
      url: o.url,
      headers: o.token ? { authorization: `Bearer ${o.token}` } : {},
      ...(o.body ? { payload: o.body } : {}),
    });
  return { app, call, ...d };
}
