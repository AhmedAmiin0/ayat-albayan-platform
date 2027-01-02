import { Inject, Injectable } from '@nestjs/common';
import { apiLinkOrigin } from '@/common/http/public-origin';
import {
  TEACHER_LINK_CONFIG,
  TeacherReportLinks,
  type TeacherLinkConfig,
  type TeacherReportLink,
} from '@/modules/reporting/reports';
import {
  joinExpiry,
  movedExpiry,
  signTeacherJoin,
  signTeacherMeet,
  signTeacherPage,
} from './join-token';

/** One lesson's teacher links (teacher_lesson_v3's and _v4's button suffixes). */
export interface TeacherLessonTokens {
  /** The signed-in report page and its button suffix, the lesson id. */
  report: TeacherReportLink;
  /** GET /join/<token>, the button's; valid until the lesson's end + 2 h. */
  join: string;
  /**
   * An address on /join/ for a text that names our classroom, of its own purpose: the installed
   * staff app claims it, so the phone opens the room there, and a browser goes on to the classroom
   * page. null while the api has no public address: the text then names that page.
   */
  joinUrl: string | null;
  /** GET /meet/<token> (teacher_lesson_v4), its own purpose; valid until the end + 2 h. */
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
    const pair = { lessonId: lesson.id, teacherId: lesson.teacherId };
    const button = { ...pair, exp: joinExpiry(lesson.ends_at) };
    const [join, meet] = [signTeacherJoin(secret, button), signTeacherMeet(secret, button)];
    const page = signTeacherPage(secret, { ...pair, exp: movedExpiry(lesson.ends_at) });
    const origin = apiLinkOrigin();
    return { report, join, joinUrl: origin && `${origin}/join/${page}`, meet };
  }
}
