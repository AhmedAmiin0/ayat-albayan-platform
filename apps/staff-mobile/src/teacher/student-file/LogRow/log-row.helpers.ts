import type { LogReportAction } from '@ab/client-core';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { studentReportHref } from '@/core/ui/lists/ReportRows';

/** The report cell's word for her action on a row (docs/47). */
const LABEL: Record<LogReportAction, () => string> = {
  edit: () => t.reports.edit,
  view: () => t.reports.view,
  write: () => t.teacherBoard.writeReport,
};

export const wordOf = (action: LogReportAction | null): string | null => action && LABEL[action]();

export const openReport = (lessonId: string, studentId: string): void =>
  router.push(studentReportHref({ lessonId, studentId }));
