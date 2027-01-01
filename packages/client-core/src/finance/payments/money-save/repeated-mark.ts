import type { MoneySaveMark, MoneySaveOptions, SentSave } from './money-save.types';

type Remembered = Pick<SentSave<unknown, unknown>, 'status' | 'mark'>;

export interface Press extends Pick<MoneySaveMark, 'form' | 'standing'> {
  /** The ids that are the form's to repeat: followed ones, and one still open when it came. */
  follows?: readonly string[];
  noTwins?: MoneySaveOptions<unknown, unknown>['noTwins'];
}

const isBooked = ({ status }: Remembered): boolean => status === 'success';

/** The marks of the saves with an id that no try has booked. */
const unanswered = (sent: readonly Remembered[]): MoneySaveMark[] => {
  const booked = new Set(sent.filter(isBooked).map(({ mark }) => mark.clientRequestId));
  return sent.map(({ mark }) => mark).filter((mark) => !booked.has(mark.clientRequestId));
};

/**
 * The mark whose id a press sends again, or null when it is a payment of its own. A save without
 * an answer may be booked, or may still arrive, so its id goes out again: first the one that the
 * form sent or follows, else the last one of any form, whatever the sum is by now. The server says
 * which send booked it. With `noTwins` a sum that moved means that it was booked, and seen.
 */
export function repeatedMark(
  sent: readonly Remembered[],
  { form, follows = [], standing, noTwins = false }: Press,
): MoneySaveMark | null {
  const open = unanswered(sent);
  const own = open.filter((mark) => mark.form === form || follows.includes(mark.clientRequestId));
  const newest = sent.at(-1)?.mark;
  const seen = (mark: MoneySaveMark) => mark !== newest || mark.standing !== standing;
  const last = open.filter((mark) => !noTwins || !seen(mark)).at(-1);
  return own.at(-1) ?? last ?? null;
}

interface Stay extends Press {
  /** The ids that the form saw on their way: their booking moves the sum. */
  waited: readonly string[];
}

/** The form sent the mark's id, saw it on its way, or came on the sum that it was first sent on. */
export const isKnownTo = (
  { form, standing, waited }: Stay,
  mark: MoneySaveMark | null,
): mark is MoneySaveMark =>
  mark !== null &&
  (mark.form === form || mark.standing === standing || waited.includes(mark.clientRequestId));

/**
 * Whether the sum had moved by the first press of a form with an id that it did not know: the
 * press may then mean a second payment. The doubt goes on with the id: a form opened later knows
 * no more of that press.
 */
export const movedBy = (mark: MoneySaveMark, stay: Stay): boolean =>
  mark.moved === true || !isKnownTo(stay, mark);
