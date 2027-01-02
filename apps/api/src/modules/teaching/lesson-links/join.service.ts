import type { TeacherJoinTarget } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { loadEnv } from '@/config/env/env';
import { firstOrigin } from '@/common/http/public-origin';
import { TeachersRepo } from '@/modules/people/teachers';
import { TEACHER_LINK_CONFIG, type TeacherLinkConfig } from '@/modules/reporting/reports';
import { joinTarget, meetTarget, teacherTarget } from './join-target';
import {
  verifyTeacherJoin,
  verifyTeacherLink,
  verifyTeacherMeet,
  verifyTeacherPage,
} from './join-token';
import { LessonLinksRepo } from './lesson-links.repo';
import { LessonLinksSettings } from './lesson-links.settings';
import { classroomPage, meetingPage, meetingTarget } from './targets';

type Read = Parameters<typeof joinTarget>;

interface AppPress {
  token: string;
  profileId: string;
}

const webOrigin = (): string => firstOrigin(loadEnv().WEB_ORIGIN);

/**
 * GET /join/:token and GET /meet/:token: the signed token's lesson, still its teacher's, read now;
 * the answer is that lesson's own room (joinTarget), its stored link (meetTarget), or null (the
 * «invalid link» page). The staff app reads the same lesson through forTeacher, for the signed-in
 * teacher the token names only. /join/ also carries the link written in a text, which is the
 * classroom page to every browser, and a staff member's meeting link (meetingPage).
 */
@Injectable()
export class TeacherJoin {
  constructor(
    private readonly repo: LessonLinksRepo,
    private readonly settings: LessonLinksSettings,
    @Inject(TEACHER_LINK_CONFIG) private readonly config: TeacherLinkConfig,
    // Named: the narrowed type leaves no class in the metadata for Nest to resolve.
    @Inject(TeachersRepo) private readonly teachers: Pick<TeachersRepo, 'idByProfile'>,
  ) {}

  async target(token: string, now: Date): Promise<string | null> {
    const page = meetingPage(token, webOrigin()) ?? this.writtenPage(token, now);
    const read = page ? null : await this.read(token, now);
    return read ? joinTarget(...read) : page;
  }

  /** Nobody is known in a browser, so the lesson is not read: the page's sign-in decides. */
  private writtenPage(token: string, now: Date): string | null {
    const { secret } = this.config;
    const origin = webOrigin();
    const written = secret && origin ? verifyTeacherPage(secret, token, now) : null;
    return written && classroomPage(origin, written.lessonId);
  }

  /** null when the token is bad or expired, or names another teacher than this login's. */
  async forTeacher(input: AppPress, now: Date): Promise<TeacherJoinTarget | null> {
    const meeting = meetingTarget(input.token, webOrigin());
    return meeting ?? this.ownLesson(input, now);
  }

  private async ownLesson(input: AppPress, now: Date): Promise<TeacherJoinTarget | null> {
    const [read, mine] = await Promise.all([
      this.read(input.token, now, verifyTeacherLink),
      this.teachers.idByProfile(input.profileId),
    ]);
    const own = read?.[1].teacherId === mine;
    return read && own ? teacherTarget(...read) : null;
  }

  /**
   * GET /meet/:token: the token's lesson judged in /join's context, so a platform lesson opens our
   * classroom, never its stored Meet link (meetTarget).
   */
  async meet(token: string, now: Date): Promise<string | null> {
    const read = await this.read(token, now, verifyTeacherMeet);
    return read ? meetTarget(...read) : null;
  }

  /** The token's lesson and the context it is judged in; null for a bad or expired token. */
  private async read(token: string, now: Date, verify = verifyTeacherJoin): Promise<Read | null> {
    const { secret } = this.config;
    const payload = secret ? verify(secret, token, now) : null;
    if (!payload) return null;
    const [lesson, { meeting_link_auto: auto }] = await Promise.all([
      this.repo.joinLesson(payload.lessonId),
      this.settings.read(),
    ]);
    const origin = firstOrigin(loadEnv().WEB_ORIGIN);
    return [lesson, { teacherId: payload.teacherId, auto, origin, now }];
  }
}
