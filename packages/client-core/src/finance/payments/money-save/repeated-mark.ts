import type { MoneySaveMark, SentSave } from './money-save.types';

type Remembered = Pick<SentSave<unknown, unknown>, 'status' | 'mark'>;

interface Press extends Pick<MoneySaveMark, 'form' | 'standing' | 'item'> {
  /** The id of the save that the pressed form follows, its own or one it found on its way. */
  follows?: string | undefined;
}

const isBooked = ({ status }: Remembered): boolean => status === 'success';

/**
 * The mark whose id a press sends again, or null when it is a payment of its own. A save without
 * an answer may be booked, so its id goes out again: from a form that sent or follows it always,
 * from a later form while the server says the same of the target. A moved sum there means that it
 * was booked, and seen.
 */
export function repeatedMark(
  sent: readonly Remembered[],
  { form, follows, standing, item }: Press,
): MoneySaveMark | null {
  const last = sent.findLast(({ mark }) => mark.item === item)?.mark;
  if (!last) return null;
  const tries = sent.filter(({ mark }) => mark.clientRequestId === last.clientRequestId);
  if (tries.some(isBooked)) return null;
  const own = tries.some(({ mark }) => mark.form === form || mark.clientRequestId === follows);
  return own || last.standing === standing ? last : null;
}
