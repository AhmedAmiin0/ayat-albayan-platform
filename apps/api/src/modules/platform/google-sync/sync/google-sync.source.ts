import { meetingModeOf, usesPlatform, type Attendance, type Grade, type Program } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { loadEnv } from '@/config/env/env';
import { firstWebOrigin } from '@/modules/teaching/classroom/classroom.config';
import { classroomUrl } from '@/modules/messaging/reminders/plan/reminders.links';
import type { EventLesson } from '@/modules/platform/google-sync/writers/calendar/event-format';
import { assertReads, lessonKind, managedFlags, toReportSource } from './google-sync.mapper';
import { GoogleSyncAcademySettings } from './google-sync.settings';

/**
 * A lesson as the calendar writer needs it. origin: platform-origin (§2.2); managed: its events are
 * the platform's to write — platform-origin, or its teacher's calendar_owner is 'platform'.
 */
export interface LessonSource {
  origin: boolean;
  managed: boolean;
  teacherId: string;
  ownerChangedAt: string | null;
  lesson: EventLesson;
}

/** A platform report as the Drive and Sheets writers need it. */
export interface ReportSource {
  reportId: string;
  studentId: string;
  studentName: string;
  studentProgram: Program | null;
  teacherName: string;
  startsAt: string;
  meetingLink: string | null;
  seq: number | null;
  report: {
    attendance: Attendance | null;
    program: Program | null;
    recited: string | null;
    new_memorization: string | null;
    revision: string | null;
    grade_overall: Grade | null;
    notes: string | null;
    homework: string | null;
  };
  pdfPath: string | null;
  pdfReady: boolean;
  version: number;
  /** false for an imported report (import_items) or a draft: never exported. */
  exportable: boolean;
}

const LESSON =
  'id, teacher_id, starts_at, ends_at, status, meeting_link, makeup_of_id, teacher:teachers(display_name_ar, meeting_mode, calendar_owner_changed_at), rule:schedule_rules!lessons_rule_id_fkey(byday, package), lesson_students(student:students(name, guardians(phone_e164)))';
const REPORT =
  'id, lesson_id, student_id, teacher_id, status, version, pdf_path, pdf_status, attendance, program, recited, new_memorization, revision, grade_overall, notes, homework';

/** A platform lesson links to its classroom page; any other keeps its own meeting link. */
const lessonLink = (platform: boolean, row: { id: string; meeting_link: string | null }) =>
  platform ? classroomUrl(firstWebOrigin(loadEnv().WEB_ORIGIN), row.id) : row.meeting_link;

/** Reads with the service role; one lesson or report per call (a handful a minute). */
@Injectable()
export class GoogleSyncSource {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly settings: GoogleSyncAcademySettings,
  ) {}

  async lesson(lessonId: string): Promise<LessonSource | null> {
    const [l, managed, { meeting_link_auto: auto }] = await Promise.all([
      this.db.from('lessons').select(LESSON).eq('id', lessonId).maybeSingle(),
      this.db
        .from('v_calendar_managed_lessons')
        .select('id, platform_origin')
        .eq('id', lessonId)
        .maybeSingle(),
      this.settings.read(),
    ]);
    assertReads([
      ['lesson', l],
      ['origin', managed],
    ]);
    if (!l.data) return null;
    const row = l.data;
    const platform = usesPlatform(meetingModeOf(row.teacher.meeting_mode), auto);
    const kind = lessonKind({ makeupOf: row.makeup_of_id, rulePackage: row.rule?.package });
    const lesson: EventLesson = {
      id: row.id,
      startsAt: row.starts_at,
      endsAt: row.ends_at,
      status: row.status,
      teacherName: row.teacher.display_name_ar,
      students: row.lesson_students.map((s) => ({
        name: s.student.name,
        phone: s.student.guardians.phone_e164,
      })),
      link: lessonLink(platform, row),
      kind,
      byday: row.rule?.byday ?? null,
    };
    return {
      ...managedFlags(managed.data),
      teacherId: row.teacher_id,
      ownerChangedAt: row.teacher.calendar_owner_changed_at ?? null,
      lesson,
    };
  }

  async report(reportId: string): Promise<ReportSource | null> {
    const r = await this.db.from('lesson_reports').select(REPORT).eq('id', reportId).maybeSingle();
    assertReads([['report', r]]);
    if (!r.data) return null;
    const rep = r.data;
    const [lesson, student, teacher, seq, imported] = await Promise.all([
      this.db
        .from('lessons')
        .select('starts_at, meeting_link')
        .eq('id', rep.lesson_id)
        .maybeSingle(),
      this.db.from('students').select('name, program').eq('id', rep.student_id).maybeSingle(),
      this.db.from('teachers').select('display_name_ar').eq('id', rep.teacher_id).maybeSingle(),
      this.db
        .from('v_lesson_sequence')
        .select('seq')
        .match({ lesson_id: rep.lesson_id, student_id: rep.student_id })
        .maybeSingle(),
      this.db
        .from('import_items')
        .select('id')
        .eq('target_table', 'lesson_reports')
        .eq('target_id', reportId)
        .limit(1),
    ]);
    assertReads([
      ['lesson', lesson],
      ['student', student],
      ['teacher', teacher],
      ['sequence', seq],
      ['import', imported],
    ]);
    if (!lesson.data || !student.data) return null;
    return toReportSource({
      rep,
      lesson: lesson.data,
      student: student.data,
      teacher: teacher.data,
      seq: seq.data,
      imported: imported.data,
    });
  }
}
