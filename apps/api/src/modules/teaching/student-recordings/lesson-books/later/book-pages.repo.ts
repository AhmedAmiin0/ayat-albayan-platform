import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { pgError, rows } from '@/common/db/errors';
import { markedPageRows, type MarkedPageRow } from './book-pages.schemas';

/** A lesson's marks of every student stay far below this (PAGE_MARKS_MAX per save). */
const MARKS_MAX = 3000;
const COLUMNS =
  'id, book_id, book_version, page, kind, x, y, w, h, color, note, ' +
  'lesson_books(title, version, status, page_count, files_path)';

/** lesson_page_marks with each mark's book, for the later view (docs/78 Part 1). */
@Injectable()
export class BookPagesRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * The lesson's spot marks on page images, of these students only when given; oldest first.
   * A typed book's word marks (x null) reach the report lines instead (docs/74 Phase 2).
   */
  async marked(lessonId: string, studentIds: readonly string[] | null): Promise<MarkedPageRow[]> {
    const q = this.db.from('lesson_page_marks').select(COLUMNS).eq('lesson_id', lessonId);
    const base = q.not('x', 'is', null);
    const scoped = studentIds === null ? base : base.in('student_id', [...studentIds]);
    const res = await scoped.order('marked_at').range(0, MARKS_MAX - 1);
    return markedPageRows.parse(rows(res));
  }

  /** The lesson's students (lesson_students). */
  async studentsOf(lessonId: string): Promise<string[]> {
    const res = await this.db
      .from('lesson_students')
      .select('student_id')
      .eq('lesson_id', lessonId);
    return rows(res).map((r) => r.student_id);
  }

  /** A family login's students, by the portal's one scope read (portal_students_of). */
  async familyOf(profileId: string): Promise<string[]> {
    const { data, error } = await this.db.rpc('portal_students_of', { p_profile: profileId });
    if (error) throw pgError(error);
    return data.map((s) => s.id);
  }
}
