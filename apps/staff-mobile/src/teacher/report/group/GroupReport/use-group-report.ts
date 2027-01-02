import { stepLines, useStudentSteps, type ReportStep } from '@ab/client-core';
import { t, type FilterPill } from '@ab/mobile-kit';
import type { GroupReportProps } from './GroupReport.types';
import { useLaterAsk } from '@/teacher/report/group/use-later-ask';
import { useOpenedForm } from '@/teacher/report/group/use-opened-form';

/** A sign and a word, never the colour alone (docs/07). */
const pill = (step: ReportStep): FilterPill<string> => {
  const word = step.sent ? t.reports.group.sent : t.reports.group.missing;
  const look = step.sent
    ? ({ tone: 'ok', glyph: 'fill' } as const)
    : ({ tone: 'act', glyph: 'hollow' } as const);
  return { value: step.id, label: `${step.name} · ${word}`, ...look };
};

export function useGroupReport({ entries, openOn, scroll }: Omit<GroupReportProps, 'children'>) {
  const steps = useStudentSteps({ entries, asked: openOn });
  const lines = stepLines(steps, {
    words: t.reports.group,
    separator: t.common.listSeparator,
  });
  useLaterAsk(steps.asks, { body: lines.leaving, onStay: steps.writeMissing });
  const heading = useOpenedForm(steps.turn, scroll);
  return { steps, lines, heading, pills: steps.steps.map(pill) };
}
