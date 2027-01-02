import {
  countsOnPackage,
  familyLessonLink,
  isTrialPackage,
  type LessonCallDirection,
} from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, one, pgError, rows } from '@/common/db/errors';
import { conflict } from '@/common/http/errors';
import type { FamilyStudent } from '@/common/push/family-readers';
import type {
  CallLesson,
  NewRing,
  RoomPerson,
} from '@/modules/teaching/classroom/live/lesson-call/lesson-call.types';
import { dayRingSchema, ringRowSchema, type DayRing, type RingRow } from './ring-row.schemas';
import { LESSON_SELECT, PERSON_SELECT, RING_SELECT } from './ring-select';

/** One side's rings of one student on one academy day. */
interface DayKey {
  studentId: string;
  direction: LessonCallDirection;
  day: string;
}

/** The day key refused the press: its number was taken by a racing press (docs/79 §2). */
const DAY_KEY = { constraints: { lesson_rings_day_seq_key: () => conflict('daily_limit') } };
/** More than the five a day the seq check allows, and more than any room holds. */
const LIMIT = 50;

/** The lesson call's reads and its one insert (service role; the service guards). */
@Injectable()
export class LessonCallRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async lesson(id: string): Promise<CallLesson | null> {
    const row = maybe(
      await this.db.from('lessons').select(LESSON_SELECT).eq('id', id).maybeSingle(),
    );
    if (!row) return null;
    const { rule, lesson_students, ...lesson } = row;
    const alone = countsOnPackage(rule) ? lesson_students : [];
    const overrides = alone.map((s) => s.student.meeting_link_override);
    return {
      ...lesson,
      trial: isTrialPackage(rule?.package),
      package: rule?.package ?? null,
      meeting_mode: row.teacher.meeting_mode,
      meeting_link: familyLessonLink(row.meeting_link, overrides),
    };
  }

  /** The student when they are on the lesson, with their family logins; null otherwise. */
  async student(lessonId: string, studentId: string): Promise<FamilyStudent | null> {
    const row = maybe(
      await this.db
        .from('lesson_students')
        .select('student:students(id, name, tz, profile_id, guardian:guardians(profile_id, tz))')
        .match({ lesson_id: lessonId, student_id: studentId })
        .maybeSingle(),
    );
    return row?.student ?? null;
  }

  /**
   * Is the student this family login's own (the portal's scope, portal_students_of: a guardian's
   * students, or a student login's own row)? False for anyone else, staff included.
   */
  async ownStudent(profileId: string, studentId: string): Promise<boolean> {
    const { data, error } = await this.db.rpc('portal_students_of', { p_profile: profileId });
    if (error) throw pgError(error);
    return data.some((s) => s.id === studentId);
  }

  /** Everyone inside the lesson's room now (the LiveKit webhook stamps the rows). */
  async inside(lessonId: string): Promise<RoomPerson[]> {
    return rows(
      await this.db
        .from('classroom_participants')
        .select(PERSON_SELECT)
        .eq('lesson_id', lessonId)
        .not('entered_at', 'is', null)
        .is('left_at', null)
        .limit(LIMIT),
    );
  }

  /** The participant behind a LiveKit identity, only within this lesson. */
  async participant(lessonId: string, identity: string): Promise<RoomPerson | null> {
    return maybe(
      await this.db
        .from('classroom_participants')
        .select(PERSON_SELECT)
        .match({ lesson_id: lessonId, identity })
        .maybeSingle(),
    );
  }

  /** Newest first: the count is the day's use, the first is the button's `last`. */
  async today(key: DayKey): Promise<DayRing[]> {
    const data = rows(
      await this.db
        .from('lesson_rings')
        .select('id, state, created_at, ended_at')
        .match({ student_id: key.studentId, direction: key.direction, academy_day: key.day })
        .order('created_at', { ascending: false })
        .limit(LIMIT),
    );
    return z.array(dayRingSchema).parse(data);
  }

  /** 409 daily_limit when a racing press took this number first. */
  async insert(ring: NewRing): Promise<RingRow> {
    const row = one(
      await this.db.from('lesson_rings').insert(ring).select(RING_SELECT).single(),
      DAY_KEY,
    );
    return ringRowSchema.parse(row);
  }
}
