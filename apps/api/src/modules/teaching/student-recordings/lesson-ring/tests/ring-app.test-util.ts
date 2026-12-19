import type { AuthUser } from '@/common/auth/verify-token';
import { httpApp } from '@/common/infra/test-root';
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

/**
 * The ring routes over HTTP, booted through StudentRecordingsModule as app.module does (no import
 * cycle); its repo, push, settings, teachers and family scope are fakes.
 */
export async function ringApp() {
  const repo = repoFake();
  const push = pushFake();
  const fakes: [unknown, unknown][] = [
    [LessonRingRepo, repo],
    [LessonRingSettings, settingsFake()],
    [PushService, push],
    [TeachersRepo, teachersFake()],
    [PortalScopes, scopesFake()],
  ];
  const users = USERS;
  const { app, call } = await httpApp({ feature: StudentRecordingsModule, fakes, users });
  return { app, call, repo, push };
}
