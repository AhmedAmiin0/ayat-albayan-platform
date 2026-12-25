import type { MoneySaveMark, SentSave } from './money-save.types';

type Remembered = Pick<SentSave<unknown, unknown>, 'status' | 'mark'>;

interface Press extends Pick<MoneySaveMark, 'form' | 'standing' | 'item'> {
  /** The id of the save that the pressed form follows, its own or one it found on its way. */
  follows?: string | undefined;
}

/** The sum before the first try counts: the next ones may find a sum that the first one moved. */
function repeats(tries: readonly Remembered[], { form, follows, standing }: Press): boolean {
  const followed = ({ mark }: Remembered) => mark.form === form || mark.clientRequestId === follows;
  return tries.some(followed) || tries[0]?.mark.standing === standing;
}

/**
 * The id that a press sends again, or null when it is a payment of its own. A save without an
 * answer may be booked, so its id goes out again: from a form that sent or follows it always, from
 * a later form while the server says the same of the target. A moved sum there means that it was
 * booked, and seen.
 */
export function repeatedId(sent: readonly Remembered[], press: Press): string | null {
  const last = sent.findLast(({ mark }) => mark.item === press.item);
  if (!last) return null;
  const { clientRequestId } = last.mark;
  const tries = sent.filter(({ mark }) => mark.clientRequestId === clientRequestId);
  const booked = tries.some(({ status }) => status === 'success');
  return !booked && repeats(tries, press) ? clientRequestId : null;
}
