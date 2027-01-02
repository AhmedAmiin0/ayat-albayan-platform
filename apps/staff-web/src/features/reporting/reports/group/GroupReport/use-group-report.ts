import { useLessonReports } from '@ab/client-core';
import { lessonWhenAt } from '@ab/shared';
import { t, useClock } from '@ab/web-kit';
import { useFollowOpen } from '@/features/reporting/reports/group/use-follow-open';
import { useOpenedForm } from '@/features/reporting/reports/group/use-opened-form';
import type { GroupReportProps } from './GroupReport.types';

type Input = Omit<GroupReportProps, 'children'>;

export function useGroupReport({ entries, openOn, onOpen, tz }: Input) {
  const clock = useClock();
  const words = t.reports.group;
  const separator = t.common.listSeparator;
  const when = (at: Date) => lessonWhenAt(at, { tz, ...clock });
  const forms = useLessonReports({ entries, asked: openOn }, { words, separator, when });
  const { steps, lines, open } = forms;
  useFollowOpen({ current: open?.id, openOn, onOpen });
  // A correction lives in the open page alone: leaving loses it, and closing the tab asks too.
  const lossless = steps.leaving.edited.length === 0;
  const lost = lossless ? '' : ` ${words.leave.editLost}`;
  return {
    ...forms,
    ...useOpenedForm(steps.turn),
    guard: lines && {
      when: steps.asks,
      lossless,
      words: { ...lines.leave, body: `${lines.leave.body}${lost}` },
      onStay: steps.stay,
    },
  };
}
