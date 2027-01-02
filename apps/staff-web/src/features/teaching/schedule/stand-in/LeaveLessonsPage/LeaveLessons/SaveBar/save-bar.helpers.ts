import { counted } from '@ab/core';
import { t } from '@ab/web-kit';
import { familyReadsText, type RowState } from '@/features/teaching/schedule/stand-in/decisions';
import type { SaveBarProps } from './SaveBar.types';

const W = t.hr.standIn.web;

/**
 * On a phone the page keeps room for a toast at its end (PageFrame). The bar covers that room, or
 * the choices of other lessons would stay there to be pressed right under the save.
 */
export const COVERS_THE_END = 'max-sm:-bottom-16 max-sm:-mb-16 max-sm:pb-16';

/** The first stand-in's message to the family, as one example of all of them. */
export const familyExample = (ready: readonly RowState[]): string | null =>
  ready.map(familyReadsText).find((text) => text !== null) ?? null;

/** A phone's room belongs to the lessons until something is ready to be sent. */
export const exampleRoom = (ready: readonly RowState[]): string | false =>
  ready.length === 0 && 'max-sm:hidden';

/** How many families a press on «accept all» tells: brothers and sisters are one. */
export function acceptAllText(proposals: readonly RowState[]): string {
  const students = proposals.flatMap(({ row }) => row.students);
  return counted(W.acceptAll, new Set(students.map((s) => s.guardian_id ?? s.id)).size);
}

/** What a press would save, and of how many. */
export function readyText({
  ready,
  total,
  busy,
}: Pick<SaveBarProps, 'ready' | 'total' | 'busy'>): string {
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
