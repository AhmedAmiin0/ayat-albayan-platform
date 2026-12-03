import { addCalendarDays } from '@ab/time';
import type { FeedbackQuery, FeedbackSortKey } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { ilikeContains } from '@/common/db/or-filter';
import type { SortSpec } from '@/common/db/list-sort';
import { readPage } from '@/common/db/page';
import { studentIdsMatching } from '@/common/student-ids.repo';
import type { PageQuery } from '@/common/http/http';
import { pgError } from '@/common/db/errors';
import type { AverageRow, FeedbackPage } from './feedback.read.types';

/**
 * Every column but the link hash and the guardian: those never leave the API. The teacher's name
 * is embedded so the list can order by it (to-one: `order=teachers(display_name_ar)`).
 */
const LIST_COLUMNS =
  'id, lesson_id, student_id, teacher_id, kind, requested_at, expires_at, rating, recommend, note, contact_phone, submitted_at, quick_rating, quick_rated_at, teachers(display_name_ar)' as const;

/**
 * R-NFR-08: allowlisted keys; unanswered rows (null) last either way; ties newest request first.
 */
const FEEDBACK_SORT: SortSpec<FeedbackSortKey> = {
  columns: {
    teacher: { column: 'teachers(display_name_ar)' },
    kind: { column: 'kind' },
    quick_rating: { column: 'quick_rating', nullsFirst: false },
    rating: { column: 'rating', nullsFirst: false },
    recommend: { column: 'recommend', nullsFirst: false },
    note: { column: 'note', nullsFirst: false },
  },
  fallback: [{ column: 'requested_at', ascending: false }],
};

const EMPTY: FeedbackPage = { rows: [], total: 0 };

const listQuery = (db: Db) => db.from('lesson_feedback').select(LIST_COLUMNS, { count: 'exact' });
type ListQuery = ReturnType<typeof listQuery>;
type Narrow = (q: ListQuery, by: { filter: FeedbackQuery; students: string[] | null }) => ListQuery;

/** One step per request filter, in the order the query names them; an unset filter keeps all. */
const NARROW: readonly Narrow[] = [
  (q, { filter }) => (filter.teacher ? q.eq('teacher_id', filter.teacher) : q),
  (q, { filter }) => (filter.lesson ? q.eq('lesson_id', filter.lesson) : q),
  (q, { filter }) => (filter.kind ? q.eq('kind', filter.kind) : q),
  (q, { filter }) => (filter.rating ? q.eq('rating', filter.rating) : q),
  (q, { filter }) => (filter.recommend ? q.eq('recommend', filter.recommend) : q),
  (q, { filter }) => (filter.quick_rating ? q.eq('quick_rating', filter.quick_rating) : q),
  (q, { filter }) => (filter.note ? q.ilike('note', ilikeContains(filter.note)) : q),
  (q, { students }) => (students ? q.in('student_id', students) : q),
  (q, { filter }) => (filter.from ? q.gte('requested_at', `${filter.from}T00:00:00Z`) : q),
  (q, { filter }) =>
    filter.to ? q.lt('requested_at', `${addCalendarDays(filter.to, 1)}T00:00:00.000Z`) : q,
];

/**
 * GET /feedback, /feedback/summary and /teachers/me/feedback reads (service role; services scope by
 * role).
 */
@Injectable()
export class FeedbackReadRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * Newest request first unless `sort` says otherwise. `from`/`to` are UTC days of the request; a
   * rating filter means answered only; `student` matches the name or code (no FK to students, so
   * their ids first), `note` contains the text.
   */
  async page(input: { filter: FeedbackQuery; page: PageQuery }): Promise<FeedbackPage> {
    const { filter, page } = input;
    const students = filter.student ? await studentIdsMatching(this.db, filter.student) : null;
    if (students?.length === 0) return EMPTY;
    const read = () =>
      NARROW.reduce((q, narrow) => narrow(q, { filter, students }), listQuery(this.db));
    return readPage(read, { ...page, sort: filter.sort, dir: filter.dir }, FEEDBACK_SORT);
  }

  /** A teacher's own rows: the teacher filter is the login, never a request parameter. */
  mine(
    teacherId: string,
    input: { filter: FeedbackQuery; page: PageQuery },
  ): Promise<FeedbackPage> {
    return this.page({ filter: { ...input.filter, teacher: teacherId }, page: input.page });
  }

  /**
   * Per-teacher averages over answered rows (v_teacher_feedback_avg); `teacherId` limits to one.
   */
  async averages(teacherId?: string): Promise<AverageRow[]> {
    const q = this.db
      .from('v_teacher_feedback_avg')
      .select('teacher_id, avg_rating, n, recommend_yes_pct');
    const { data, error } = await (teacherId ? q.eq('teacher_id', teacherId) : q);
    if (error) throw pgError(error);
    return data.flatMap((r) =>
      r.teacher_id === null || r.n === null || r.n === 0
        ? []
        : [
            {
              teacher_id: r.teacher_id,
              avg_rating: Number(r.avg_rating),
              n: r.n,
              recommend_yes_pct: Number(r.recommend_yes_pct),
            },
          ],
    );
  }

  async students(
    ids: readonly string[],
  ): Promise<{ id: string; code: string | null; name: string }[]> {
    if (ids.length === 0) return [];
    const { data, error } = await this.db
      .from('students')
      .select('id, code, name')
      .in('id', [...new Set(ids)]);
    if (error) throw pgError(error);
    return data;
  }

  async teachers(ids: readonly string[]): Promise<{ id: string; display_name_ar: string }[]> {
    if (ids.length === 0) return [];
    const { data, error } = await this.db
      .from('teachers')
      .select('id, display_name_ar')
      .in('id', [...new Set(ids)]);
    if (error) throw pgError(error);
    return data;
  }
}
