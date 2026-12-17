import type { TablesInsert } from '@ab/db';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done, maybe, one } from '@/common/db/errors';
import { ownershipOf } from '@/modules/sales/sales';
import { salesOwnsLesson } from './lesson-resources.mapper';
import type { LessonResourceRow, ResourceLesson } from './lesson-resources.types';

const COLUMNS =
  'id, lesson_id, teacher_id, kind, title, url, storage_path, mime, size_bytes, duration_ms, created_at, deleted_at';

const SALES_FACTS =
  'rule:schedule_rules!lessons_rule_id_fkey(created_from_lead_id), lesson_students(student_id)';

/** A lesson's resources are few; the list is still bounded. */
const LIST_MAX = 200;

/** lesson_resources (service role; the access gate decides who may ask, rule 9). */
@Injectable()
export class LessonResourcesRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async lesson(id: string): Promise<ResourceLesson | null> {
    return maybe(await this.db.from('lessons').select('id, teacher_id').eq('id', id).maybeSingle());
  }

  /** Does this student attend the lesson? */
  async attends(input: { studentId: string; lessonId: string }): Promise<boolean> {
    const row = maybe(
      await this.db
        .from('lesson_students')
        .select('lesson_id')
        .eq('lesson_id', input.lessonId)
        .eq('student_id', input.studentId)
        .maybeSingle(),
    );
    return row !== null;
  }

  /** is_my_sales_lesson (migration 187) for the service role: booked from her lead or hers. */
  async salesOwns(input: { profileId: string; lessonId: string }): Promise<boolean> {
    const [own, facts] = await Promise.all([
      ownershipOf(this.db, input.profileId),
      this.db.from('lessons').select(SALES_FACTS).eq('id', input.lessonId).maybeSingle(),
    ]);
    return salesOwnsLesson(own, maybe(facts));
  }

  /** Live resources of the lesson, newest first (lesson_resources_lesson_idx). */
  async ofLesson(lessonId: string): Promise<LessonResourceRow[]> {
    return maybe(
      await this.db
        .from('lesson_resources')
        .select(COLUMNS)
        .eq('lesson_id', lessonId)
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .range(0, LIST_MAX - 1),
    );
  }

  async byId(id: string): Promise<LessonResourceRow | null> {
    return maybe(await this.db.from('lesson_resources').select(COLUMNS).eq('id', id).maybeSingle());
  }

  async insert(row: TablesInsert<'lesson_resources'>): Promise<LessonResourceRow> {
    return one(await this.db.from('lesson_resources').insert(row).select(COLUMNS).single());
  }

  /** Soft delete; a repeat keeps the first instant. */
  async remove(input: { id: string; at: string }): Promise<void> {
    done(
      await this.db
        .from('lesson_resources')
        .update({ deleted_at: input.at })
        .eq('id', input.id)
        .is('deleted_at', null),
    );
  }

  /** Takes the right to post the resource's chat card: true for exactly one caller. */
  async claimCard(input: { id: string; at: string }): Promise<boolean> {
    const row = maybe(
      await this.db
        .from('lesson_resources')
        .update({ card_posted_at: input.at })
        .eq('id', input.id)
        .is('card_posted_at', null)
        .select('id')
        .maybeSingle(),
    );
    return row !== null;
  }

  /** Gives the claim back when posting failed, so the outbox retry posts it. */
  async releaseCard(id: string): Promise<void> {
    done(await this.db.from('lesson_resources').update({ card_posted_at: null }).eq('id', id));
  }
}
