import type { MoneySaveMark, SentSave } from './money-save.types';

type Remembered = Pick<SentSave<unknown, unknown>, 'status' | 'mark'>;

interface Press extends Pick<MoneySaveMark, 'form' | 'standing'> {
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
  { form, follows = [], standing }: Press,
): MoneySaveMark | null {
  const open = unanswered(sent);
  const own = open.findLast((mark) => mark.form === form || follows.includes(mark.clientRequestId));
  if (own) return own;
  const last = sent.at(-1)?.mark;
  return open.find((mark) => mark === last && mark.standing === standing) ?? null;
}

/**
 * Whether the sum had moved by the first press of a form with an id that is not its own: the press
 * may then mean a second payment. Not with an id it saw on its way, whose booking moves the sum.
 * The doubt goes on with the id: a form opened later knows no more of that press.
 */
export function movedBy(
  mark: MoneySaveMark,
  { form, standing, waited }: Press & { waited: readonly string[] },
): MoneySaveMark['moved'] {
  if (mark.form === form || mark.moved) return mark.moved;
  return mark.standing !== standing && !waited.includes(mark.clientRequestId);
}
