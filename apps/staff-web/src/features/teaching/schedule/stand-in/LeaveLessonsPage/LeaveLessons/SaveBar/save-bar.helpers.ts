import { counted } from '@ab/core';
import { t } from '@ab/web-kit';
import { familyReadsText, type RowState } from '@/features/teaching/schedule/stand-in/decisions';
import type { SaveBarProps } from './SaveBar.types';

const W = t.hr.standIn.web;

/** The first stand-in's message to the family, as one example of all of them. */
export const familyExample = (ready: readonly RowState[]): string | null =>
  ready.map(familyReadsText).find((text) => text !== null) ?? null;

/** What a press would save, and of how many. */
export function readyText({ ready, total, busy }: SaveBarProps): string {
  if (busy) return W.rowSaving;
  if (ready.length === 0) return W.noneReady;
  const forms = ready.length === total ? W.ready : W.readyOf;
  return counted(forms, ready.length).replace('{of}', String(total));
}

/** The reasons stand in the rows, which a phone may not show. */
export const problemLines = ({ refused, unsure }: SaveBarProps['summary']): string[] => [
  ...(refused > 0 ? [counted(W.refusedCount, refused)] : []),
  ...(unsure > 0 ? [counted(W.unsureCount, unsure)] : []),
];
