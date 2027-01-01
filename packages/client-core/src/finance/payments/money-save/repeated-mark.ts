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

interface Stay extends Pick<Press, 'form' | 'standing'> {
  /** The marks of the form's stays, this one included. */
  forms: readonly symbol[];
  /** The ids that the form saw on their way: their booking moves the sum. */
  waited: readonly string[];
}

/** The form saw the mark's id on its way, or sent it: during an earlier stay on the same sum. */
const isKnownTo = ({ form, forms, standing, waited }: Stay, mark: MoneySaveMark): boolean =>
  mark.form === form ||
  waited.includes(mark.clientRequestId) ||
  (mark.standing === standing && forms.includes(mark.form));

/** The press repeats a try that the form knows, or one made on the sum that it shows. */
export const needsNoSums = (stay: Stay, mark: MoneySaveMark | null): boolean =>
  mark !== null && (isKnownTo(stay, mark) || mark.standing === stay.standing);

/**
 * Whether the press may mean a second payment: its form did not know of the id. An equal paid sum
 * is no proof that it did, as a refund made elsewhere sets the sum back. The doubt goes on with
 * the id: a form opened later knows no more of that press.
 */
export const isInDoubt = (mark: MoneySaveMark, stay: Stay): boolean =>
  mark.inDoubt === true || !isKnownTo(stay, mark);
