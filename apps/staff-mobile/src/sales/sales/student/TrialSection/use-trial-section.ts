import { canPickTrialDate, type SalesTrialLesson, type TrialOutcome } from '@ab/shared';
import { router } from 'expo-router';
import { useHolds, t, type, useTheme } from '@ab/mobile-kit';
import { useClockCycle, useViewerTz, whenIn } from '@/core/lib/clock';
import { inTree, useTreeBase, type TreeBase } from '@/core/nav/tree-base';
import { chatTrialHref } from '@/trial-date';
import { fill } from '@/sales/sales/lib/sales-text';
import type { TrialSectionProps, TrialStudent } from './TrialSection.types';

/** The latest trial still ahead is changed (moved); otherwise a new date is booked. */
const CHANGES: Partial<Record<TrialOutcome, true>> = { upcoming: true };

const wordsFor = (trial: readonly SalesTrialLesson[] | undefined) =>
  CHANGES[trial?.[0]?.outcome ?? 'moved'] === true
    ? { label: t.trialDate.editAction, a11y: t.sales.student.trial.edit }
    : { label: t.trialDate.action, a11y: t.sales.student.trial.again };

const pickable = (student: TrialStudent | null) =>
  student !== null && canPickTrialDate(student.status) ? student : null;

/** The book button for a student whose trial date may be picked; null hides it. */
function bookAction(
  base: TreeBase,
  student: TrialStudent | null,
  trial: TrialSectionProps['trial'],
) {
  if (!student) return null;
  const words = wordsFor(trial);
  const target = { studentId: student.id, name: student.name, program: student.program };
  return {
    label: words.label,
    a11y: fill(words.a11y, { name: student.name }),
    onPress: () => router.push(inTree(base, chatTrialHref(target))),
  };
}

export function useTrialSection({ trial, student }: TrialSectionProps) {
  const { color } = useTheme();
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const allowed = useHolds('self.sales_money');
  const base = useTreeBase();
  return {
    book: bookAction(base, allowed ? pickable(student) : null, trial),
    when: (l: SalesTrialLesson) =>
      `${whenIn(new Date(l.starts_at), tz, cycle)} ${t.schedule.viewerTime}`,
    rowStyle: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: 8,
      minHeight: 36,
      borderBottomWidth: 1,
      borderBottomColor: color.rule,
    },
    text: {
      fontFamily: type.ui[500],
      fontSize: type.size.sm,
      lineHeight: type.lineHeight(type.size.sm),
      color: color.ink,
    },
  };
}
