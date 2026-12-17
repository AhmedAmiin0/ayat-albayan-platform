import type { LessonResourceKind } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import { afterCursor, type KeysetSpec } from '@/common/db/page';
import type {
  LessonRef,
  LessonSpan,
  LessonsRead,
  MediaMessageRow,
  MediaRead,
  MediaResourceRow,
} from './media-tabs.types';

const MESSAGE_COLUMNS =
  'id, body, kind, created_at, attachment_path, attachment_mime, attachment_size, attachment_name, attachment_duration_ms' as const;
const RESOURCE_COLUMNS =
  'id, lesson_id, kind, title, url, storage_path, mime, size_bytes, duration_ms, created_at' as const;
const LESSON_COLUMNS = 'id, starts_at, ends_at, own:lesson_students!inner(student_id)' as const;
/** A lesson that never took place holds no chat. */
const NOT_HELD = '(cancelled_by_teacher,cancelled_by_admin,rescheduled)';

/** Newest first on (created_at, id): rows sharing an instant are never lost at a page edge. */
const NEWEST_FIRST: KeysetSpec = { column: 'created_at', ascending: false };

/**
 * The resources tab reads the student's latest lessons' resources: about two years of weekly
 * lessons, and an id list that still fits one request.
 */
const RESOURCE_LESSONS = 150;

/**
 * Saved media reads (service role; ChannelAccess decided who asks). Every read is bounded
 * (limit + 1 = more to read) and newest first; messages walk channel_messages_kind_idx,
 * resources lesson_resources (lesson_id, created_at desc).
 */
@Injectable()
export class ChannelMediaTabsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The chat's live messages of one kind; `bodyLike` narrows text rows to those with a link. */
  async messages(
    read: MediaRead,
    filter: { kind: string; bodyLike: string },
  ): Promise<MediaMessageRow[]> {
    const live = this.db
      .from('channel_messages')
      .select(MESSAGE_COLUMNS)
      .eq('channel_id', read.channelId)
      .eq('kind', filter.kind)
      .is('deleted_at', null)
      .ilike('body', filter.bodyLike);
    return rows(await afterCursor(live, NEWEST_FIRST, read.before).limit(read.limit + 1));
  }

  /**
   * The student's latest lessons that may hold resources; a teacher's read keeps her own
   * lessons only (another teacher of the student gets none of hers).
   */
  async resourceLessons(read: MediaRead): Promise<LessonRef[]> {
    const lessons = this.db
      .from('lessons')
      .select(LESSON_COLUMNS)
      .eq('own.student_id', read.studentId);
    const mine = read.teacherId === undefined ? lessons : lessons.eq('teacher_id', read.teacherId);
    const res = await mine.order('starts_at', { ascending: false }).limit(RESOURCE_LESSONS);
    return rows(res).map((l) => ({ id: l.id, starts_at: l.starts_at }));
  }

  /** The live resources of one kind on the given lessons. */
  async resources(
    read: MediaRead,
    scope: { kind: LessonResourceKind; lessonIds: readonly string[] },
  ): Promise<MediaResourceRow[]> {
    if (scope.lessonIds.length === 0) return [];
    const live = this.db
      .from('lesson_resources')
      .select(RESOURCE_COLUMNS)
      .in('lesson_id', scope.lessonIds)
      .eq('kind', scope.kind)
      .is('deleted_at', null);
    return rows(await afterCursor(live, NEWEST_FIRST, read.before).limit(read.limit + 1));
  }

  /**
   * The student's latest lessons that start by `upTo` (a page's messages fall among them); a
   * teacher's read keeps her own, so no other teacher's lesson id or time reaches her.
   */
  async lessons(input: LessonsRead): Promise<LessonSpan[]> {
    const lessons = this.db
      .from('lessons')
      .select(LESSON_COLUMNS)
      .eq('own.student_id', input.studentId)
      .lte('starts_at', input.upTo)
      .not('status', 'in', NOT_HELD);
    const { teacherId } = input;
    const mine = teacherId === undefined ? lessons : lessons.eq('teacher_id', teacherId);
    const res = await mine.order('starts_at', { ascending: false }).limit(input.limit);
    return rows(res).map((l) => ({ id: l.id, starts_at: l.starts_at, ends_at: l.ends_at }));
  }
}
