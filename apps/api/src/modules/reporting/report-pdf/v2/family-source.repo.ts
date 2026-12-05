import {
  contentRanges,
  reportContentSchema,
  type ReportContent,
  type SurahRange,
} from '@ab/shared';
import type { Db } from '@/common/db/db.module';
import { pgError } from '@/common/db/errors';
import { readFailed } from '@/modules/reporting/report-pdf/source-reads';

/** What the v2 family report reads beyond the v1 source (form_version 2 only). */
export interface FamilyExtras {
  content: ReportContent;
  /** Every range of the student's other submitted v2 reports up to this one (juz progress). */
  history: SurahRange[];
  /**
   * The student's next open lesson after this one and after now (never one already past), if
   * booked.
   */
  nextLessonAt: string | null;
}

interface V2Report {
  id: string;
  student_id: string;
  content: unknown;
  submitted_at: string | null;
}

const OPEN = ['scheduled', 'confirmed'] as const;

const contentOf = (raw: unknown): ReportContent => {
  const parsed = reportContentSchema.safeParse(raw ?? {});
  return parsed.success ? parsed.data : reportContentSchema.parse({});
};

/** The next lesson must start after both this lesson's start and now. */
const nextAfter = (at: { startsAt: string; now: Date }): string =>
  new Date(Math.max(Date.parse(at.startsAt), at.now.getTime())).toISOString();

/** v1 reports are never read; a late report or re-render never names a past lesson. */
export async function loadFamilyExtras(
  db: Db,
  report: V2Report,
  at: { startsAt: string; now: Date },
): Promise<FamilyExtras> {
  let history = db
    .from('lesson_reports')
    .select('content')
    .eq('student_id', report.student_id)
    .eq('form_version', 2)
    .eq('status', 'submitted')
    .neq('id', report.id);
  if (report.submitted_at) history = history.lte('submitted_at', report.submitted_at);
  const [past, next] = await Promise.all([
    history,
    db
      .from('lessons')
      .select('starts_at, lesson_students!inner(student_id)')
      .eq('lesson_students.student_id', report.student_id)
      .gt('starts_at', nextAfter(at))
      .in('status', [...OPEN])
      .order('starts_at', { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);
  if (past.error) throw pgError(past.error, readFailed('v2 history read'));
  if (next.error) throw pgError(next.error, readFailed('next lesson read'));
  return {
    content: contentOf(report.content),
    history: past.data.flatMap((r) => contentRanges(contentOf(r.content))),
    nextLessonAt: next.data?.starts_at ?? null,
  };
}
