import { stepLines, useStudentSteps } from '@ab/client-core';
import { t } from '@ab/web-kit';
import { useOpenedForm } from '@/features/reporting/reports/group/use-opened-form';
import type { GroupReportProps } from './GroupReport.types';

export function useGroupReport({ entries, openOn }: Omit<GroupReportProps, 'children'>) {
  const steps = useStudentSteps({ entries, asked: openOn });
  const words = t.reports.group;
  const lines = stepLines(steps, { words, separator: t.common.listSeparator });
  return {
    steps,
    lines,
    ...useOpenedForm(steps.turn),
    leave: { ...words.leave, body: lines.leaving },
  };
}
