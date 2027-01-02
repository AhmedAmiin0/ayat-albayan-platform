import type { Tables, TablesInsert } from '@ab/db';
import {
  heldOnMeet,
  joinWindowConfig,
  lessonAcademyDefault,
  meetingModeOf,
  type JoinWindowConfig,
} from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { ClassroomSettings } from './classroom.settings';
import { isSalesLesson } from '@/modules/sales/sales/schedule/sales-lessons';
import { done, maybe, one, pgError, rows } from '@/common/db/errors';

export type JoinLesson = Pick<
  Tables<'lessons'>,
  'id' | 'teacher_id' | 'starts_at' | 'ends_at' | 'status' | 'room_opened_at' | 'room_ended_at'
>;
const JOIN_COLUMNS = 'id, teacher_id, starts_at, ends_at, status, room_opened_at, room_ended_at';
export type JoinLinkRow = Tables<'lesson_join_links'>;
const MEET_COLUMNS =
  'meeting_link, rule:schedule_rules!lessons_rule_id_fkey(package), teacher:teachers(meeting_mode)';

/** Who the family's link goes to: the student's guardian. */
interface SendContext {
  student: { id: string; name: string };
  guardian: { id: string; phone: string; tz: string };
}

/** Reads and writes of the classroom routes (service role; the services guard). */
@Injectable()
export class ClassroomRepo {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly settings: ClassroomSettings,
  ) {}

  /** The classroom window from settings (join_opens_before_min / join_closes_after_min, cached). */
  async joinWindow(): Promise<JoinWindowConfig> {
    return joinWindowConfig(await this.settings.read());
  }

  /** Held on Meet (heldOnMeet, as the room's join decides): the family joins by the Meet link. */
  async onMeet(lessonId: string): Promise<boolean> {
    const [answer, settings] = await Promise.all([
      this.db.from('lessons').select(MEET_COLUMNS).eq('id', lessonId).maybeSingle(),
      this.settings.read(),
    ]);
    const data = maybe(answer);
    const mode = meetingModeOf(data?.teacher.meeting_mode);
    const academy = lessonAcademyDefault(data?.rule?.package, settings);
    return heldOnMeet(mode, data?.meeting_link ?? null, academy);
  }

  async lesson(id: string): Promise<JoinLesson | null> {
    const data = maybe(await this.db.from('lessons').select(JOIN_COLUMNS).eq('id', id).maybeSingle());
    return data;
  }

  /** Is the student still on the lesson? Their link stays behind when they are taken off it. */
  async isOn(lessonId: string, studentId: string): Promise<boolean> {
    const on = { lesson_id: lessonId, student_id: studentId };
    const read = this.db.from('lesson_students').select('student_id').match(on).maybeSingle();
    return maybe(await read) !== null;
  }

  /** Stamps room_opened_at once; a second call keeps the first time. */
  async openRoom(id: string, at: string): Promise<JoinLesson | null> {
    done(await this.db.from('lessons').update({ room_opened_at: at }).eq('id', id).is('room_opened_at', null));
    return this.lesson(id);
  }

  async teacherName(teacherId: string): Promise<string | null> {
    const data = maybe(await this.db.from('teachers').select('display_name_ar').eq('id', teacherId).maybeSingle());
    return data?.display_name_ar ?? null;
  }

  async profileName(profileId: string): Promise<string | null> {
    const data = maybe(await this.db.from('profiles').select('full_name').eq('id', profileId).maybeSingle());
    return data?.full_name ?? null;
  }

  /** Is the lesson one of an assigned student of this assistant? */
  async assistsLesson(profileId: string, lessonId: string): Promise<boolean> {
    const mine = await this.db.from('student_assistants').select('student_id').eq('profile_id', profileId);
    if (mine.error) throw pgError(mine.error);
    const ids = mine.data.map((r) => r.student_id);
    if (!ids.length) return false;
    const data = rows(await this.db
      .from('lesson_students')
      .select('student_id')
      .eq('lesson_id', lessonId)
      .in('student_id', ids)
      .limit(1));
    return data.length > 0;
  }

  /** Is the lesson in this salesperson's scope: booked from one of their leads, or a trial of one of their students? */
  salesOwnsLesson(profileId: string, lessonId: string): Promise<boolean> {
    return isSalesLesson(this.db, { profileId, lessonId });
  }

  /** null when the student is not on the lesson or has no guardian phone. */
  async sendContext(lessonId: string, studentId: string): Promise<SendContext | null> {
    const on = await this.db.from('lesson_students').select('student_id').match({ lesson_id: lessonId, student_id: studentId }).maybeSingle();
    if (on.error) throw pgError(on.error);
    if (!on.data) return null;
    const student = await this.db.from('students').select('id, name, guardian_id').eq('id', studentId).maybeSingle();
    if (student.error) throw pgError(student.error);
    if (!student.data) return null;
    const g = await this.db.from('guardians').select('id, phone_e164, tz').eq('id', student.data.guardian_id).maybeSingle();
    if (g.error) throw pgError(g.error);
    if (!g.data?.phone_e164) return null;
    const guardian = { id: g.data.id, phone: g.data.phone_e164, tz: g.data.tz };
    return { student: { id: student.data.id, name: student.data.name }, guardian };
  }

  async insertLink(row: TablesInsert<'lesson_join_links'>): Promise<JoinLinkRow> {
    const data = one(await this.db.from('lesson_join_links').insert(row).select('*').single());
    return data;
  }

  async linkByHash(hash: string): Promise<JoinLinkRow | null> {
    return this.linkWhere('token_hash', hash);
  }

  /** The (lesson, student) row a family join token resolves to (StudentLinkRepo.lessonLinkId). */
  async linkById(id: string): Promise<JoinLinkRow | null> {
    return this.linkWhere('id', id);
  }

  private async linkWhere(column: 'id' | 'token_hash', value: string): Promise<JoinLinkRow | null> {
    const data = maybe(await this.db
      .from('lesson_join_links')
      .select('*')
      .eq(column, value)
      .maybeSingle());
    return data;
  }
}
