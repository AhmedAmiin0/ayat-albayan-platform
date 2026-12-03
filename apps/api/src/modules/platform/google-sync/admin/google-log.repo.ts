import type { GoogleSyncItemView } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { pgError } from '@/common/db/errors';
import { logView } from './google-log.mapper';
import type { LogLesson, LogRow } from './google-log.types';

const COLUMNS =
  'id, kind, state, skip_reason, google_id, attempts, last_error, planned, updated_at, lesson_id, student_id';

/** The sync log (GET /admin/google/items): the last 100 rows, named by student and date. */
@Injectable()
export class GoogleLogRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async recent(limit = 100): Promise<GoogleSyncItemView[]> {
    const { data, error } = await this.db
      .from('google_sync_items')
      .select(COLUMNS)
      .order('updated_at', { ascending: false })
      .limit(limit);
    if (error) throw pgError(error);
    return this.view(data);
  }

  async one(id: string): Promise<GoogleSyncItemView | null> {
    const { data, error } = await this.db
      .from('google_sync_items')
      .select(COLUMNS)
      .eq('id', id)
      .maybeSingle();
    if (error) throw pgError(error);
    return data ? ((await this.view([data]))[0] ?? null) : null;
  }

  private async view(rows: LogRow[]): Promise<GoogleSyncItemView[]> {
    const lessonIds = [...new Set(rows.map((r) => r.lesson_id).filter((x): x is string => !!x))];
    const [lessonOf, people] = await Promise.all([
      this.lessons(lessonIds),
      this.studentNames(rows, lessonIds),
    ]);
    return rows.map((r) => logView(r, { lesson: lessonOf.get(r.lesson_id ?? ''), people }));
  }

  private async lessons(ids: string[]): Promise<Map<string, LogLesson>> {
    if (!ids.length) return new Map();
    const { data, error } = await this.db
      .from('lessons')
      .select('id, starts_at, lesson_students(student_id)')
      .in('id', ids);
    if (error) throw pgError(error);
    return new Map(data.map((l) => [l.id, l]));
  }

  private async studentNames(rows: LogRow[], lessonIds: string[]): Promise<Map<string, string>> {
    const direct = rows.map((r) => r.student_id).filter((x): x is string => !!x);
    const ids = [...new Set([...direct, ...(await this.lessonStudents(lessonIds))])];
    if (!ids.length) return new Map();
    const { data, error } = await this.db.from('students').select('id, name').in('id', ids);
    if (error) throw pgError(error);
    return new Map(data.map((s) => [s.id, s.name]));
  }

  private async lessonStudents(lessonIds: string[]): Promise<string[]> {
    if (!lessonIds.length) return [];
    const { data, error } = await this.db
      .from('lesson_students')
      .select('student_id')
      .in('lesson_id', lessonIds);
    if (error) throw pgError(error);
    return data.map((s) => s.student_id);
  }
}
