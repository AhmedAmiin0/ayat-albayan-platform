import { useLessonReports } from '@ab/client-core';
import { lessonWhenAt } from '@ab/shared';
import { t, useClock } from '@ab/web-kit';
import { useOpenedForm } from '@/features/reporting/reports/group/use-opened-form';
import type { GroupReportProps } from './GroupReport.types';

type Input = Omit<GroupReportProps, 'children'>;

export function useGroupReport({ entries, openOn, tz }: Input) {
  const clock = useClock();
  const words = t.reports.group;
  const separator = t.common.listSeparator;
  const when = (at: Date) => lessonWhenAt(at, { tz, ...clock });
  const forms = useLessonReports({ entries, asked: openOn }, { words, separator, when });
  const { steps, lines } = forms;
  const { edited, lost } = steps.leaving;
  // Such words live in the open page alone: leaving loses them, and closing the tab asks too.
  const lossless = lost.length === 0;
  const warning = edited.length > 0 ? words.leave.editLost : words.leave.textLost;
  const alone = lossless ? null : { when: true, words: t.reports.v2.leave };
  return {
    ...forms,
    ...useOpenedForm(steps.turn),
    guard: lines
      ? {
          when: steps.asks,
          lossless,
          words: {
            ...lines.leave,
            body: lossless ? lines.leave.body : `${lines.leave.body} ${warning}`,
          },
          onStay: steps.stay,
        }
      : alone,
  };
}
