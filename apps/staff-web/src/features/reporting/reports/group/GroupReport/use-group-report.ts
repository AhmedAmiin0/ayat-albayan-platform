import { stepLines, useStudentSteps, type StudentFormPort } from '@ab/client-core';
import { lessonWhenAt, type ReportFormEntry } from '@ab/shared';
import { t, useClock } from '@ab/web-kit';
import { useFollowOpen } from '@/features/reporting/reports/group/use-follow-open';
import { useOpenedForm } from '@/features/reporting/reports/group/use-opened-form';
import type { GroupReportProps } from './GroupReport.types';

type Input = Omit<GroupReportProps, 'children'>;

export function useGroupReport({ entries, openOn, onOpen, tz }: Input) {
  const clock = useClock();
  const steps = useStudentSteps({ entries, asked: openOn });
  const many = entries.length > 1;
  const words = t.reports.group;
  const lines = stepLines(steps, {
    words,
    separator: t.common.listSeparator,
    when: (at) => lessonWhenAt(at, { tz, ...clock }),
  });
  useFollowOpen({ current: many ? steps.current?.id : undefined, openOn, onOpen });
  // A correction lives in the open page alone: leaving loses it, and closing the tab asks too.
  const loses = steps.leaving.edited.length > 0;
  const leave = loses
    ? { ...lines.leave, body: `${lines.leave.body} ${words.leave.editLost}` }
    : lines.leave;
  return {
    steps,
    lines: many ? lines : null,
    ...useOpenedForm(steps.turn),
    portOf: ({ student }: ReportFormEntry): StudentFormPort => ({
      name: many ? student.name : null,
      sent: steps.sent,
      tell: steps.tell,
    }),
    guard: many
      ? { when: steps.asks, lossless: !loses, words: leave, onStay: steps.stay }
      : null,
  };
}
