import type { MoneySaveMark, SentSave } from './money-save.types';

type Remembered = Pick<SentSave<unknown, unknown>, 'status' | 'mark'>;

interface Press extends Pick<MoneySaveMark, 'form' | 'standing' | 'item'> {
  /** The ids that are the form's to repeat: followed ones, and one still open when it came. */
  follows?: readonly string[];
}

const isBooked = ({ status }: Remembered): boolean => status === 'success';

/** The marks of the saves with an id that no try has booked. */
const unanswered = (sent: readonly Remembered[]): MoneySaveMark[] => {
  const booked = new Set(sent.filter(isBooked).map(({ mark }) => mark.clientRequestId));
  return sent.map(({ mark }) => mark).filter((mark) => !booked.has(mark.clientRequestId));
};

/**
 * The mark whose id a press sends again, or null when it is a payment of its own. A save without
 * an answer may be booked, so its id goes out again: from a form that sent or follows it always,
 * whatever other forms have sent since; from a later form while it is the last one and the server
 * says the same of the target. A moved sum there means that it was booked, and seen.
 */
export function repeatedMark(
  sent: readonly Remembered[],
  { form, follows = [], standing, item }: Press,
): MoneySaveMark | null {
  const saves = sent.filter(({ mark }) => mark.item === item);
  const open = unanswered(saves);
  const own = open.findLast((mark) => mark.form === form || follows.includes(mark.clientRequestId));
  if (own) return own;
  const last = saves.at(-1)?.mark;
  return open.find((mark) => mark === last && mark.standing === standing) ?? null;
}
