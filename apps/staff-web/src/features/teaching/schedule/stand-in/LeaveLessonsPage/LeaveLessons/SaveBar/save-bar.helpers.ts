import { familyReadsText, type RowState } from '@/features/teaching/schedule/stand-in/decisions';
import { t } from '@ab/web-kit';

/** The first stand-in's message to the family, as one example of all of them. */
export function familyExample(ready: readonly RowState[]): string | null {
  const first = ready.find((s) => s.decision?.choice === 'stand_in');
  if (!first?.person) return null;
  const text = familyReadsText(first.row, first.person.name);
  return t.hr.standIn.web.familyReads.replace('{text}', text);
}
