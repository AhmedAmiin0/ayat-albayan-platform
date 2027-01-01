import { fillSlots, useStudentSteps, type SentNotice } from '@ab/client-core';
import { t } from '@ab/web-kit';
import { useOpenedForm } from './use-opened-form';
import type { GroupReportProps } from './GroupReport.types';

const names = (of: readonly string[]) => of.join(t.common.listSeparator);

function noticeLine(notice: SentNotice | null): string {
  if (!notice) return '';
  const { name, left } = notice;
  const words = t.reports.group;
  return left.length > 0
    ? fillSlots(words.sentLeft, { name, left: names(left) })
    : words.allSent;
}

export function useGroupReport({ entries, openOn }: Omit<GroupReportProps, 'children'>) {
  const steps = useStudentSteps({ entries, asked: openOn });
  const words = t.reports.group.leave;
  const left = names(steps.missing.map((s) => s.name));
  return {
    steps,
    ...useOpenedForm(steps.turn),
    line: noticeLine(steps.notice),
    leave: { ...words, body: fillSlots(words.body, { left }) },
  };
}
