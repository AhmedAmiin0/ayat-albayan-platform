import { t, useTheme } from '@ab/mobile-kit';
import type { FamilyToggleProps } from './FamilyToggle.types';

export function useFamilyToggle({ chip, summary, open }: FamilyToggleProps) {
  const { color } = useTheme();
  const s = t.inbox.subscription;
  // Open, each row carries its own chip.
  const folded = open ? [] : summary.chips;
  const words = [chip.label, ...folded.map((c) => c.label), summary.count].join(' · ');
  return {
    color,
    folded,
    a11yLabel: `${open ? s.hideStudents : s.showStudents} — ${words}`,
    rotate: open ? '180deg' : '0deg',
  };
}
