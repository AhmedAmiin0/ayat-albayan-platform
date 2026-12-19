import { Test } from '@nestjs/testing';
import { bootWith } from '@/common/auth/auth.fakes';
import type { AuthUser } from '@/common/auth/verify-token';
import { messagingRoot } from '@/common/infra/test-root';
import { PushService } from '@/common/push/push.service';
import { PortalScopes } from '@/modules/people/portal';
import { TeachersRepo } from '@/modules/people/teachers';
import { StudentRecordingsModule } from '@/modules/teaching/student-recordings';
import { LessonRingRepo } from '@/modules/teaching/student-recordings/lesson-ring/lesson-ring.repo';
import { LessonRingSettings } from '@/modules/teaching/student-recordings/lesson-ring/lesson-ring.settings';
import {
  ADMIN,
  GUARDIAN,
  OTHER_GUARDIAN,
  OTHER_TEACHER,
  pushFake,
  repoFake,
  scopesFake,
  settingsFake,
  STUDENT_LOGIN,
  TEACHER,
  teachersFake,
} from './lesson-ring.fakes';

const USERS: Record<string, AuthUser> = {
  teacher: TEACHER,
  otherTeacher: OTHER_TEACHER,
  guardian: GUARDIAN,
  otherGuardian: OTHER_GUARDIAN,
  student: STUDENT_LOGIN,
  admin: ADMIN,
};

interface Call {
  method: 'GET' | 'POST';
  url: string;
  who: keyof typeof USERS;
  body?: object;
}

/**
 * The ring routes over HTTP, booted through StudentRecordingsModule as app.module does (no import
 * cycle); its repo, push, settings, teachers and family scope are fakes.
 */
export async function ringApp() {
  const repo = repoFake();
  const push = pushFake();
  const overrides: [unknown, unknown][] = [
    [LessonRingRepo, repo],
    [LessonRingSettings, settingsFake()],
    [PushService, push],
    [TeachersRepo, teachersFake()],
    [PortalScopes, scopesFake()],
  ];
  const builder = overrides.reduce(
    (b, [token, value]) => b.overrideProvider(token).useValue(value),
    Test.createTestingModule({ imports: [messagingRoot(StudentRecordingsModule)] }),
  );
  const app = await bootWith(builder, USERS);
  const call = (input: Call) =>
    app.inject({
      method: input.method,
      url: input.url,
      headers: { authorization: `Bearer ${input.who}` },
      ...(input.body ? { payload: input.body } : {}),
    });
  return { app, call, repo, push };
}
