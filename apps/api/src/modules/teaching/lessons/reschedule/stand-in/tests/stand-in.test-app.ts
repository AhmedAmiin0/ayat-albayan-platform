// HTTP harness of the stand-in routes (test-only): the real controllers, guards, gate and contract
// checks; each route's service answers what a test sets.
import { SETTING_DEFAULTS } from '@ab/settings';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { PERMISSION_RESOLVER, systemResolver, TOKEN_VERIFIER } from '@/common/auth/auth.guard';
import { messagingRoot } from '@/common/infra/test-root';
import { SettingsService } from '@/common/settings/settings.service';
import { TeachersRepo } from '@/modules/people/teachers';
import {
  type LESSON_USERS,
  TEACHER,
  TEACHER_ID,
  verifyLessonUser,
} from '@/modules/teaching/lessons/lessons.fakes';
import { StandInModule } from '@/modules/teaching/lessons/reschedule/stand-in';
import {
  CoverLists,
  KeepInLeave,
  StandInLeaves,
} from '@/modules/teaching/lessons/reschedule/stand-in/leaves';
import { StandInOptions } from '@/modules/teaching/lessons/reschedule/stand-in/teachers';
import { TouchedLessons } from '@/modules/teaching/lessons/reschedule/stand-in/touched';

export interface Asking {
  method?: 'GET' | 'POST';
  url: string;
  token?: keyof typeof LESSON_USERS;
  body?: object;
}

export async function standInApp() {
  const answers = {
    leaves: vi.fn(),
    rows: vi.fn(),
    teachers: vi.fn(),
    keep: vi.fn(),
    touched: vi.fn(),
  };
  const all = vi.fn();
  const idByProfile = async (id: string) => (id === TEACHER.id ? TEACHER_ID : null);
  const mod = await Test.createTestingModule({ imports: [messagingRoot(StandInModule)] })
    .overrideProvider(PERMISSION_RESOLVER)
    .useValue(systemResolver)
    .overrideProvider(TOKEN_VERIFIER)
    .useValue(verifyLessonUser)
    .overrideProvider(SettingsService)
    .useValue({ all })
    .overrideProvider(TeachersRepo)
    .useValue({ idByProfile })
    .overrideProvider(StandInLeaves)
    .useValue({ list: answers.leaves })
    .overrideProvider(CoverLists)
    .useValue({ of: answers.rows })
    .overrideProvider(StandInOptions)
    .useValue({ of: answers.teachers })
    .overrideProvider(KeepInLeave)
    .useValue({ keep: answers.keep })
    .overrideProvider(TouchedLessons)
    .useValue({ of: answers.touched })
    .compile();
  const app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  const part = (on: boolean) =>
    all.mockResolvedValue({
      ...SETTING_DEFAULTS,
      hr_enabled: on,
      hr_leave_lessons_enabled: on,
    });
  const call = ({ method = 'GET', url, token = 'admin', body }: Asking) =>
    app.inject({ method, url, headers: { authorization: `Bearer ${token}` }, payload: body });
  return { app, answers, part, call };
}
