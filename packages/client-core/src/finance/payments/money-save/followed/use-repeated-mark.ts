import { useState } from 'react';
import type { MoneySaveMark, SentSave } from '../money-save.types';
import { type Press, repeatedMark } from '../repeated-mark';

type Saves = readonly SentSave<unknown, unknown>[];

interface OpenForm extends Omit<Press, 'follows'> {
  target: MoneySaveMark['target'];
  /** The mark of the save that the form follows. */
  followed: readonly MoneySaveMark[];
}

const withMark = (held: readonly MoneySaveMark[], mark: MoneySaveMark | null) =>
  mark === null || held.some((other) => other.clientRequestId === mark.clientRequestId)
    ? held
    : [...held, mark];

/**
 * The mark that the next press repeats. An open form holds each one that was once its to repeat
 * until it hears of its booking: the app forgets a save after an hour, and the sum may move under
 * the form by that very payment.
 */
export function useRepeatedMark(
  saves: Saves,
  { target, followed, ...press }: OpenForm,
): MoneySaveMark | null {
  const [held, setHeld] = useState<readonly MoneySaveMark[]>([]);
  const booked = saves
    .filter(({ status }) => status === 'success')
    .map(({ mark }) => mark.clientRequestId);
  const open = held.filter(({ clientRequestId }) => !booked.includes(clientRequestId));
  const follows = [...open, ...followed].map(({ clientRequestId }) => clientRequestId);
  const last = open.filter((mark) => mark.target === target).at(-1) ?? null;
  const mark = repeatedMark(saves, { ...press, follows }) ?? last;
  const next = withMark(open, mark);
  if (next.length !== held.length || next !== open) setHeld(next);
  return mark;
}
