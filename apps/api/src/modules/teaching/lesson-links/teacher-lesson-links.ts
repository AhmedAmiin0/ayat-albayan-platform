import { Inject, Injectable } from '@nestjs/common';
import {
  TEACHER_LINK_CONFIG,
  TeacherReportLinks,
  type TeacherLinkConfig,
  type TeacherReportLink,
} from '@/modules/reporting/reports';
import { joinExpiry, signTeacherJoin, signTeacherMeet } from './join-token';

/** One lesson's teacher links (teacher_lesson_v3's and _v4's button suffixes). */
export interface TeacherLessonTokens {
  /** The signed-in report page and its button suffix, the lesson id. */
  report: TeacherReportLink;
  /** Valid until the lesson end + 2 h. */
  join: string;
  /** GET /meet/<token> (teacher_lesson_v4), its own purpose; the same expiry as join. */
  meet: string;
}

interface LinkLesson {
  id: string;
  teacherId: string;
  ends_at: string;
}

/**
 * The teacher's links of one lesson: the /join and /meet tokens, signed with FEEDBACK_TOKEN_SECRET
 * and stored nowhere, and the signed-in report page (no report token any more). null
 * when the secret or the web origin is not configured: the producers then keep their fallbacks.
 */
@Injectable()
export class TeacherLessonLinks {
  constructor(
    private readonly reports: TeacherReportLinks,
    @Inject(TEACHER_LINK_CONFIG) private readonly config: TeacherLinkConfig,
  ) {}

  /** Signed in memory; still a promise, as the reminder and the alert await it. */
  forLesson(lesson: LinkLesson): Promise<TeacherLessonTokens | null> {
    return Promise.resolve(this.tokens(lesson));
  }

  private tokens(lesson: LinkLesson): TeacherLessonTokens | null {
    const report = this.reports.forLesson(lesson);
    const { secret } = this.config;
    if (!report || !secret) return null;
    const exp = joinExpiry(lesson.ends_at);
    const pair = { lessonId: lesson.id, teacherId: lesson.teacherId, exp };
    return { report, join: signTeacherJoin(secret, pair), meet: signTeacherMeet(secret, pair) };
  }
}
