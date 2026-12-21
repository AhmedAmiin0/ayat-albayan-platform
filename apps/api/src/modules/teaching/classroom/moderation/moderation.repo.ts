import type { Tables, TablesInsert } from '@ab/db';
import { isTrialPackage, meetingModeOf, type TeacherMeetingMode } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { AuditService } from '@/common/audit/audit.service';
import { DB, type Db } from '@/common/db/db.module';
import { done, isUniqueViolation, maybe, pgError, rows } from '@/common/db/errors';
import { readRoomLessons } from '@/modules/teaching/classroom/max-duration/max-duration.repo';
import type { RoomLesson } from '@/modules/teaching/classroom/max-duration/kept-rooms.types';

export type ParticipantRow = Tables<'classroom_participants'>;

/** Who is (or was) let in: a staff login, or the guest link a family came by. */
export type Principal = { userId: string } | { joinLinkId: string };

export const ROOM_FLAG_COLUMNS =
  'meeting_link, rule:schedule_rules!lessons_rule_id_fkey(package), teacher:teachers(meeting_mode)';

interface RoomFlags {
  trial: boolean;
  pkg: string | null;
  mode: TeacherMeetingMode | null;
  link: string | null;
}

const NO_ROOM_FLAGS: RoomFlags = { trial: false, pkg: null, mode: null, link: null };

/** classroom_participants / classroom_blocks columns of a principal. */
export const principalColumns = (p: Principal): { user_id: string | null; join_link_id: string | null } =>
  'userId' in p ? { user_id: p.userId, join_link_id: null } : { user_id: null, join_link_id: p.joinLinkId };

/** The principal of a participant row; null when its login or link is gone. */
export function principalOf(row: Pick<ParticipantRow, 'user_id' | 'join_link_id'>): Principal | null {
  if (row.join_link_id) return { joinLinkId: row.join_link_id };
  return row.user_id ? { userId: row.user_id } : null;
}

interface BlockInput {
  lessonId: string;
  principal: Principal;
  /** The remover (admin or the lesson's teacher). */
  blockedBy: string;
  /** The removed participant, for the audit trail. */
  target: Pick<ParticipantRow, 'identity' | 'role' | 'name'>;
}

/** Joins and removals of the classroom (service role; the services guard). */
@Injectable()
export class ModerationRepo {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly audit: AuditService,
  ) {}

  async addParticipant(row: TablesInsert<'classroom_participants'>): Promise<void> {
    done(await this.db.from('classroom_participants').insert(row));
  }

  /** The lesson with who is inside its room now, read as the max-duration sweep reads it. */
  roomLessons(ids: readonly string[]): Promise<RoomLesson[]> {
    return readRoomLessons(this.db, ids);
  }

  /**
   * What the room needs of the lesson: a trial (its rule's package is 'trial') has no text chat;
   * the teacher's mode, the lesson's own link and the academy default of its package
   * (lessonAcademyDefault) decide whether it is held on Meet (heldOnMeet).
   */
  async roomFlags(lessonId: string): Promise<RoomFlags> {
    const data = maybe(await this.db
      .from('lessons')
      .select(ROOM_FLAG_COLUMNS)
      .eq('id', lessonId)
      .maybeSingle());
    if (!data) return NO_ROOM_FLAGS;
    const pkg = data.rule?.package ?? null;
    const mode = meetingModeOf(data.teacher.meeting_mode);
    return { trial: isTrialPackage(pkg), pkg, mode, link: data.meeting_link };
  }

  /** The participant behind an identity, only within this lesson. */
  async participant(lessonId: string, identity: string): Promise<ParticipantRow | null> {
    const data = maybe(await this.db
      .from('classroom_participants')
      .select('*')
      .match({ lesson_id: lessonId, identity })
      .maybeSingle());
    return data;
  }

  async isBlocked(lessonId: string, principal: Principal): Promise<boolean> {
    const cols = principalColumns(principal);
    const column = cols.user_id ? 'user_id' : 'join_link_id';
    const value = cols.user_id ?? cols.join_link_id ?? '';
    const data = rows(await this.db
      .from('classroom_blocks')
      .select('id')
      .eq('lesson_id', lessonId)
      .eq(column, value)
      .limit(1));
    return data.length > 0;
  }

  /**
   * Idempotent: a second removal of the same principal keeps the one block (and is audited again).
   */
  async block(input: BlockInput): Promise<void> {
    const cols = principalColumns(input.principal);
    const { error } = await this.db
      .from('classroom_blocks')
      .insert({ lesson_id: input.lessonId, blocked_by: input.blockedBy, ...cols });
    if (error && !isUniqueViolation(error)) throw pgError(error);
    await this.audit.record({
      actorId: input.blockedBy,
      entity: 'lessons',
      entityId: input.lessonId,
      action: 'participant_removed',
      after: { ...input.target, ...cols },
    });
  }
}
