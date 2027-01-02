import { useLessonReports } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { useClockCycle, whenIn } from '@/core/lib/clock';
import { useOpenedForm } from '@/teacher/report/group/use-opened-form';
import type { GroupReportProps } from './GroupReport.types';

type Input = Pick<GroupReportProps, 'entries' | 'openOn' | 'scroll' | 'tz'>;

/** The title over the scroll names the open student; one student keeps the form's own title. */
export function useGroupReport({ entries, openOn, scroll, tz }: Input) {
  const cycle = useClockCycle();
  const forms = useLessonReports(
    { entries, asked: openOn },
    {
      words: t.reports.group,
      separator: t.common.listSeparator,
      when: (at) => whenIn(at, tz, cycle),
    },
  );
  const { open, steps, lines } = forms;
  // One student's correction is kept on the phone; only words that can never be sent are lost.
  const alone = steps.leaving.lost.some((step) => step.text === 'refused');
  const own = alone ? { asks: true, words: t.reports.v2.leave, onStay: () => undefined } : null;
  const question = lines ? { asks: steps.asks, words: lines.leave, onStay: steps.stay } : own;
  const title = open ? t.reports.entryFor.replace('{name}', open.name) : t.reports.formTitle;
  return { ...forms, question, title, heading: useOpenedForm(steps.turn, scroll) };
}
