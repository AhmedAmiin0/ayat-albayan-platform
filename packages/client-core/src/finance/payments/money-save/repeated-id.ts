import type { MoneySaveMark, SentSave } from './money-save.types';

type Remembered = Pick<SentSave<unknown, unknown>, 'status' | 'mark'>;

/**
 * The id that a press sends again, or null when it is a payment of its own. A save without an
 * answer may be booked, so its id goes out again: from its own form always, from a later form while
 * the server says the same of the target. A moved sum there means that it was booked, and seen.
 */
export function repeatedId(
  sent: readonly Remembered[],
  { form, standing, item }: Pick<MoneySaveMark, 'form' | 'standing' | 'item'>,
): string | null {
  const last = sent.findLast(({ mark }) => mark.item === item)?.mark;
  if (!last) return null;
  const { clientRequestId } = last;
  const booked = sent.some(
    (save) => save.status === 'success' && save.mark.clientRequestId === clientRequestId,
  );
  const same = last.form === form || last.standing === standing;
  return same && !booked ? clientRequestId : null;
}
