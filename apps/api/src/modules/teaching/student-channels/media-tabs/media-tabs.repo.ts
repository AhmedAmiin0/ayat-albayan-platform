import type { LessonResourceKind } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import type {
  LessonRef,
  MediaMessageRow,
  MediaRead,
  MediaResourceRow,
} from './media-tabs.types';

const MESSAGE_COLUMNS =
  'id, body, kind, created_at, attachment_path, attachment_mime, attachment_size, attachment_name, attachment_duration_ms' as const;
const RESOURCE_COLUMNS =
  'id, lesson_id, kind, title, url, storage_path, mime, size_bytes, duration_ms, created_at, lesson:lessons!inner(starts_at, own:lesson_students!inner(student_id))' as const;
const LESSON_COLUMNS = 'id, starts_at, own:lesson_students!inner(student_id)' as const;
/** A lesson that never took place holds no chat. */
const NOT_HELD = '(cancelled_by_teacher,cancelled_by_admin,rescheduled)';

/** No cursor: every row is older than infinity (no branch on a missing `before`). */
const NEWEST = 'infinity';

/**
 * Saved media reads (service role; ChannelAccess decided who asks). Every read is bounded
 * (limit + 1 = more to read) and newest first; messages walk channel_messages_kind_idx.
 */
@Injectable()
export class ChannelMediaTabsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The chat's live messages of one kind; `bodyLike` narrows text rows to those with a link. */
  async messages(
    read: MediaRead,
    filter: { kind: string; bodyLike: string },
  ): Promise<MediaMessageRow[]> {
    const res = await this.db
      .from('channel_messages')
      .select(MESSAGE_COLUMNS)
      .eq('channel_id', read.channelId)
      .eq('kind', filter.kind)
      .is('deleted_at', null)
      .ilike('body', filter.bodyLike)
      .lt('created_at', read.before ?? NEWEST)
      .order('created_at', { ascending: false })
      .limit(read.limit + 1);
    return rows(res);
  }

  /** The live resources of one kind on the student's lessons, with each lesson's start. */
  async resources(read: MediaRead, kind: LessonResourceKind): Promise<MediaResourceRow[]> {
    const res = await this.db
      .from('lesson_resources')
      .select(RESOURCE_COLUMNS)
      .eq('lesson.own.student_id', read.studentId)
      .eq('kind', kind)
      .is('deleted_at', null)
      .lt('created_at', read.before ?? NEWEST)
      .order('created_at', { ascending: false })
      .limit(read.limit + 1);
    return rows(res).map(({ lesson, ...row }) => ({
      ...row,
      lesson: { starts_at: lesson.starts_at },
    }));
  }

  /** The student's latest lessons that start by `upTo` (a page's messages fall among them). */
  async lessons(input: { studentId: string; upTo: string; limit: number }): Promise<LessonRef[]> {
    const res = await this.db
      .from('lessons')
      .select(LESSON_COLUMNS)
      .eq('own.student_id', input.studentId)
      .lte('starts_at', input.upTo)
      .not('status', 'in', NOT_HELD)
      .order('starts_at', { ascending: false })
      .limit(input.limit);
    return rows(res).map((l) => ({ id: l.id, starts_at: l.starts_at }));
  }
}
