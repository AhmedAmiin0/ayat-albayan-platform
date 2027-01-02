import { stepLines, useStudentSteps, type StudentFormPort } from '@ab/client-core';
import type { ReportFormEntry } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { useClockCycle, whenIn } from '@/core/lib/clock';
import { useOpenedForm } from '@/teacher/report/group/use-opened-form';
import type { GroupReportProps } from './GroupReport.types';

type Input = Pick<GroupReportProps, 'entries' | 'openOn' | 'scroll' | 'tz'>;

export function useGroupReport({ entries, openOn, scroll, tz }: Input) {
  const cycle = useClockCycle();
  const steps = useStudentSteps({ entries, asked: openOn });
  const many = entries.length > 1;
  const lines = stepLines(steps, {
    words: t.reports.group,
    separator: t.common.listSeparator,
    when: (at) => whenIn(at, tz, cycle),
  });
  const open = many ? steps.current?.name : undefined;
  return {
    steps,
    lines: many ? lines : null,
    title: open ? t.reports.entryFor.replace('{name}', open) : t.reports.formTitle,
    heading: useOpenedForm(steps.turn, scroll),
    portOf: ({ student }: ReportFormEntry): StudentFormPort => ({
      name: many ? student.name : null,
      sent: steps.sent,
      tell: steps.tell,
    }),
  };
}
