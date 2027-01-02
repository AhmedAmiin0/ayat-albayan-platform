import type { LessonStatus } from '@ab/catalog';
import type { Tables } from '@ab/db';
import {
  isOpenLesson,
  joinWindowConfig,
  OPEN_LESSON_STATUSES,
  type JoinWindowConfig,
} from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { RULE_MARK } from '@/common/db/on-package';
import { comesBack, EVERYBODY } from '@/common/rules/own-report';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';
import { done, isUniqueViolation, maybe, pgError, rows } from '@/common/db/errors';
import { hashLinkToken, linkExpiry, newLinkToken } from '@/modules/teaching/classroom/join/join-link.token';
import type { LinkStudent } from './student-link.flags';

type StudentLinkRow = Pick<Tables<'student_join_links'>, 'id' | 'student_id' | 'revoked_at'>;
type LessonTimes = 'id' | 'starts_at' | 'ends_at' | 'room_opened_at' | 'room_ended_at';
export type StudentLesson = Pick<Tables<'lessons'>, LessonTimes> & {
  teacher_name: string;
};
/** What the (lesson, student) row needs of its lesson: the id and the end (its expiry). */
type LinkLesson = Pick<StudentLesson, 'id' | 'ends_at'>;
type LessonEmbed = Pick<Tables<'lessons'>, LessonTimes> & {
  status: LessonStatus;
  teacher: { display_name_ar: string } | null;
  rule: { counted_on: string } | null;
  everybody: Parameters<typeof comesBack>[0]['children'];
};
const AHEAD_SELECT =
  'id, status, starts_at, ends_at, room_opened_at, room_ended_at, ' +
  `teacher:teachers(display_name_ar), ${RULE_MARK}, lesson_students!inner(student_id), ` +
  `everybody:lesson_students(${EVERYBODY})`;

const toStudentLesson = (l: LessonEmbed): StudentLesson => ({
  id: l.id,
  starts_at: l.starts_at,
  ends_at: l.ends_at,
  room_opened_at: l.room_opened_at,
  room_ended_at: l.room_ended_at,
  teacher_name: l.teacher?.display_name_ar ?? '',
});

const AHEAD = 20;

/** Reads and writes of the student's long-lived link (migration 191; service role, the services guard). */
@Injectable()
export class StudentLinkRepo {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly settings: ClassroomSettings,
  ) {}

  /** The classroom window from settings (join_opens_before_min / join_closes_after_min, cached). */
  async joinWindow(): Promise<JoinWindowConfig> {
    return joinWindowConfig(await this.settings.read());
  }

  /** is_test: the student half of the double condition (docs/56). */
  async student(id: string): Promise<LinkStudent | null> {
    const data = maybe(await this.db.from('students').select('id, name, is_test').eq('id', id).maybeSingle());
    return data;
  }

  /** Creates the student's link, or rotates it: the new hash replaces the old one (which then dies). */
  async saveLink(input: { studentId: string; hash: string; actorId: string }): Promise<void> {
    const row = { student_id: input.studentId, token_hash: input.hash, revoked_at: null, created_by: input.actorId, created_at: new Date().toISOString() };
    done(await this.db.from('student_join_links').upsert(row, { onConflict: 'student_id' }));
  }

  async linkByHash(hash: string): Promise<StudentLinkRow | null> {
    const data = maybe(await this.db.from('student_join_links').select('id, student_id, revoked_at').eq('token_hash', hash).maybeSingle());
    return data;
  }

  /**
   * The student's lessons in these statuses (open ones by default) whose room has not closed yet
   * (ended at most closesAfterMin ago), by start.
   */
  async lessonsAhead(
    studentId: string,
    now: Date,
    statuses: readonly LessonStatus[] = OPEN_LESSON_STATUSES,
  ): Promise<StudentLesson[]> {
    return (await this.ahead(studentId, now, statuses)).map(toStudentLesson);
  }

  /** The lessons the student's own link opens: the open ones and those they come back to. */
  async lessonsToEnter(studentId: string, now: Date): Promise<StudentLesson[]> {
    const held = await this.ahead(studentId, now, [...OPEN_LESSON_STATUSES, 'completed']);
    const enters = (l: LessonEmbed) =>
      isOpenLesson(l.status) || comesBack({ ...l, children: l.everybody }, studentId);
    return held.filter(enters).map(toStudentLesson);
  }

  private async ahead(
    studentId: string,
    now: Date,
    statuses: readonly LessonStatus[],
  ): Promise<LessonEmbed[]> {
    const { closesAfterMin } = await this.joinWindow();
    const since = new Date(now.getTime() - closesAfterMin * 60_000).toISOString();
    return rows(await this.db
      .from('lessons')
      .select(AHEAD_SELECT)
      .eq('lesson_students.student_id', studentId)
      .in('status', [...statuses])
      .gte('ends_at', since)
      .order('starts_at')
      .limit(AHEAD)
      .overrideTypes<LessonEmbed[], { merge: false }>());
  }

  /**
   * The lesson_join_links row a student-link join goes in by: one per (lesson, student), so a removal
   * from the room (classroom_blocks.join_link_id) holds on every later join. Its token is never handed
   * out (the student's own link is the credential); it only exists because the row needs one.
   */
  async lessonLinkId(input: { lesson: LinkLesson; studentId: string }): Promise<string> {
    const found = await this.findLessonLink(input.lesson.id, input.studentId);
    if (found) return found;
    const row = {
      lesson_id: input.lesson.id,
      student_id: input.studentId,
      token_hash: hashLinkToken(newLinkToken()),
      expires_at: linkExpiry(input.lesson, await this.joinWindow()),
    };
    const { data, error } = await this.db.from('lesson_join_links').insert(row).select('id').single();
    if (!error) return data.id;
    // Two joins at once: the other one created it.
    const raced = isUniqueViolation(error) ? await this.findLessonLink(input.lesson.id, input.studentId) : null;
    if (!raced) throw pgError(error);
    return raced;
  }

  private async findLessonLink(lessonId: string, studentId: string): Promise<string | null> {
    const data = maybe(await this.db
      .from('lesson_join_links')
      .select('id')
      .match({ lesson_id: lessonId, student_id: studentId })
      .maybeSingle());
    return data?.id ?? null;
  }
}
