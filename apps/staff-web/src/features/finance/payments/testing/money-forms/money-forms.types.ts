import type { Permission } from '@ab/catalog';
import type { ReactElement } from 'react';

/** The body of a save as the server reads it: the id is what it looks for first. */
export interface SentBody {
  [field: string]: unknown;
  clientRequestId: string;
}

/** One form of the office that books money, with the page that opens it. */
export interface MoneyForm {
  name: string;
  permissions: readonly Permission[];
  page: () => ReactElement;
  /** What the server says of the family or the teacher, never newer than before the save. */
  read: (path: string) => unknown;
  /** From the page as drawn to the open form, as far as it can be sent or waits. */
  open: () => Promise<void>;
  /** Where its save goes. */
  post: string;
  /** What the server answers for the booking of `body`. */
  view: (body: SentBody, replayed: boolean) => unknown;
  /** A text field of the form. */
  entry: string;
  press: string;
  saving: string;
  saved: RegExp;
  /** What a form opened again says of the lost save that its press repeats. */
  found: RegExp;
}

/**
 * What comes of a save: booked and answered; booked, its answer lost; refused; or booked, its
 * answer on its way until the test lets it through.
 */
export type SaveFate = 'answered' | 'lost' | 'refused' | 'held';
