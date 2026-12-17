import { prepareCard } from '@ab/client-core';
import type { PortalPrepare } from '@ab/shared';
import { dateText, type DateTextOptions } from '@ab/time';
import { useId } from 'react';
import { buttonVariants, t, useClock } from '@ab/web-kit';
import type { Props, ReportLine } from './LastReport.types';

const DAY = { weekday: 'long', day: 'numeric', month: 'long' } as const;
const OPEN = buttonVariants({ variant: 'secondary', size: 'sm', className: 'justify-self-start' });

/** The report's lesson date on the student's clock; null when the report has none. */
function dateLineOf(at: string | null, opts: DateTextOptions): string | null {
  if (!at) return null;
  return t.portal.lessonScreen.lastReportOf.replace('{date}', dateText(new Date(at), opts, DAY));
}

/** The homework and the next plan, each only when the teacher wrote it. */
function linesOf(prepare: PortalPrepare): ReportLine[] {
  const card = prepareCard({ prepare });
  return [
    { label: t.portal.homework, text: card?.homework ?? '' },
    { label: t.portal.nextPlan, text: card?.nextPlan ?? '' },
  ].filter((line) => line.text !== '');
}

export function useLastReport({ student, prepare }: Props) {
  const { locale } = useClock();
  return {
    titleId: useId(),
    dateLine: dateLineOf(prepare.lesson_starts_at, { tz: student.tz, locale }),
    lines: linesOf(prepare),
    report: { reportId: prepare.report_id },
    search: { studentId: student.id, recording: undefined },
    open: OPEN,
  };
}
