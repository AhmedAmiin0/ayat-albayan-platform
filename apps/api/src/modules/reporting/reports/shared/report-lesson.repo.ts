import { memoryOf, type MemoryView } from '@ab/shared';
import type { Tables } from '@ab/db';
import type { BalanceView } from '@ab/money';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { pgError } from '@/common/db/errors';
import { onPackage, PACKAGE_RULE } from '@/common/db/on-package';
import { type NumberedLesson, ReportNumberRepo } from './report-number';
import { storedContent } from '@/modules/reporting/reports/v2/report-v2.mapper';

const BALANCE_COLUMNS =
  'subscription_id, student_id, lessons_total, lessons_used, remaining, ended_at, projected_end_at';
type BalanceRow = Omit<Tables<'v_subscription_balance'>, 'is_last' | 'lessons_used_before'>;

/** A view row may lack its student or package (outer joins): such a row names no balance. */
function balanceEntry(r: BalanceRow): [string, BalanceView][] {
  if (!r.student_id || !r.subscription_id) return [];
  const counts = {
    lessons_total: r.lessons_total ?? 0,
    lessons_used: r.lessons_used ?? 0,
    remaining: r.remaining ?? 0,
  };
  const dates = { ended_at: r.ended_at, projected_end_at: r.projected_end_at };
  return [[r.student_id, { subscription_id: r.subscription_id, ...counts, ...dates }]];
}

const HISTORY_COLUMNS =
  `id, student_id, form_version, content, lesson_students!lesson_reports_lesson_id_student_id_fkey!inner(lessons!inner(${PACKAGE_RULE}))` as const;

/** Enough submitted v2 reports per student to find each track's last range. */
const MEMORY_DEPTH = 30;

// One read per student, bounded by a head count or a limit: PostgREST cannot count or limit per
// group in one call, and a grouped RPC needs a migration (a lane after B). A lesson has a few
// students, so the reads stay few and small; a batched read of each student's whole history
// would grow with it.

/**
 * Lesson numbers, package balances and the v2 memorization history shown on the report form
 * (R-REP-01, R-LES-03, R-SUB-03).
 */
@Injectable()
export class ReportLessonRepo {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly numbers: ReportNumberRepo,
  ) {}

  /** The number beside the package size on the form (ReportNumberRepo). */
  lessonNumbers(lesson: NumberedLesson, studentIds: readonly string[]) {
    return this.numbers.lessonNumbers(lesson, studentIds);
  }

  /** Each student's newest package (v_subscription_balance, is_last); absent without one. */
  async packages(studentIds: readonly string[]): Promise<Map<string, BalanceView>> {
    if (studentIds.length === 0) return new Map();
    const { data, error } = await this.db
      .from('v_subscription_balance')
      .select(BALANCE_COLUMNS)
      .in('student_id', [...studentIds])
      .eq('is_last', true);
    if (error) throw pgError(error);
    return new Map(data.flatMap(balanceEntry));
  }

  /**
   * The teacher's memorization history (v2 form): per student, the last range of each track in
   * their newest submitted v2 reports. v1 reports are never read; `exclude` leaves out the
   * reports on this form (an edit must not suggest after its own range).
   */
  async memory(
    studentIds: readonly string[],
    exclude: readonly string[],
  ): Promise<Map<string, MemoryView>> {
    const depth = MEMORY_DEPTH + exclude.length;
    const views = await Promise.all(
      studentIds.map(async (id) => {
        const rows = (await this.history(id, depth)).filter((r) => !exclude.includes(r.id));
        return [id, memoryOf(rows.flatMap((r) => storedContent(r) ?? []))] as const;
      }),
    );
    return new Map(views);
  }

  /** One student's newest submitted v2 reports of private lessons, at most `depth`. */
  private async history(studentId: string, depth: number) {
    const read = this.db.from('lesson_reports').select(HISTORY_COLUMNS);
    const { data, error } = await onPackage(read, 'lesson_students.lessons')
      .eq('student_id', studentId)
      .eq('form_version', 2)
      .eq('status', 'submitted')
      .order('submitted_at', { ascending: false })
      .order('id')
      .limit(depth);
    if (error) throw pgError(error);
    return data;
  }
}
