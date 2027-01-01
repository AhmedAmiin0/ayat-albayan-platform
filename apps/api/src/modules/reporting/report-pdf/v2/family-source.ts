import {
  contentRanges,
  reportContentSchema,
  type ReportContent,
  type SurahRange,
} from '@ab/shared';
import type { Db } from '@/common/db/db.module';
import { onPackage, PACKAGE_RULE } from '@/common/db/on-package';

/** What the v2 family report reads beyond the v1 source (form_version 2 only). */
export interface FamilyExtras {
  content: ReportContent;
  /** Every range of the student's other submitted v2 reports up to this one (juz progress). */
  history: SurahRange[];
  /** The student's next open lesson after this one and after now (never one already past), if booked. */
  nextLessonAt: string | null;
}

type V2Report = { id: string; student_id: string; content: unknown; submitted_at: string | null };

const OPEN = ['scheduled', 'confirmed'] as const;

const contentOf = (raw: unknown): ReportContent => {
  const parsed = reportContentSchema.safeParse(raw ?? {});
  return parsed.success ? parsed.data : reportContentSchema.parse({});
};

interface ReportedLesson {
  startsAt: string;
  now: Date;
  /** The group course the lesson belongs to; null for a private lesson. */
  seriesId: string | null;
}

/** Embeds the lesson's rule only to filter on its series. */
const SERIES_RULE = 'rule:schedule_rules!lessons_rule_id_fkey!inner()';
const LESSON_OF = 'lesson_students!lesson_reports_lesson_id_student_id_fkey!inner';

/**
 * A private report tells only of private lessons, the report of a group course only of that course:
 * two teachers write them, and neither may read the student's other lessons in their own report.
 */
function ownReports(db: Db, seriesId: string | null) {
  const from = db.from('lesson_reports');
  return seriesId === null
    ? onPackage(
        from.select(`content, ${LESSON_OF}(lessons!inner(${PACKAGE_RULE}))` as const),
        'lesson_students.lessons',
      )
    : from
        .select(`content, ${LESSON_OF}(lessons!inner(${SERIES_RULE}))` as const)
        .eq('lesson_students.lessons.rule.series_id', seriesId);
}

function ownLessons(db: Db, seriesId: string | null) {
  const from = db.from('lessons');
  return seriesId === null
    ? onPackage(
        from.select(`starts_at, lesson_students!inner(student_id), ${PACKAGE_RULE}` as const),
      )
    : from
        .select(`starts_at, lesson_students!inner(student_id), ${SERIES_RULE}` as const)
        .eq('rule.series_id', seriesId);
}

/** The next lesson must start after both this lesson's start and now. */
const nextAfter = (at: ReportedLesson): string =>
  new Date(Math.max(Date.parse(at.startsAt), at.now.getTime())).toISOString();

/** v1 reports are never read; a late report or re-render never names a past lesson. */
export async function loadFamilyExtras(
  db: Db,
  report: V2Report,
  at: ReportedLesson,
): Promise<FamilyExtras> {
  let history = ownReports(db, at.seriesId)
    .eq('student_id', report.student_id)
    .eq('form_version', 2)
    .eq('status', 'submitted')
    .neq('id', report.id);
  if (report.submitted_at) history = history.lte('submitted_at', report.submitted_at);
  const [past, next] = await Promise.all([
    history,
    ownLessons(db, at.seriesId)
      .eq('lesson_students.student_id', report.student_id)
      .gt('starts_at', nextAfter(at))
      .in('status', [...OPEN])
      .order('starts_at', { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);
  if (past.error) throw new Error(`v2 history read failed: ${past.error.message}`);
  if (next.error) throw new Error(`next lesson read failed: ${next.error.message}`);
  return {
    content: contentOf(report.content),
    history: past.data.flatMap((r) => contentRanges(contentOf(r.content))),
    nextLessonAt: next.data?.starts_at ?? null,
  };
}
