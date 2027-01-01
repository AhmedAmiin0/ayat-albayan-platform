import type { SubscriptionView } from '@ab/money';
import type { CallHandler, SeenCall } from '@ab/testing/mock-call';
import type { ReactElement } from 'react';

/** What becomes of a save: `lost` is booked without an answer, `held` waits for the test. */
export type Fate = 'answered' | 'lost' | 'refused' | 'held';

/** What a read shows: the bookings so far, the state before them, or no answer at all. */
export type Reads = 'now' | 'old' | 'failing';

export interface BookingServerOptions<TRow> {
  /** The path that books. */
  path: string;
  book: (sent: SeenCall) => TRow;
  read: (request: SeenCall, booked: readonly TRow[]) => unknown;
  /** Every other write, e.g. a quote: it fails with the reads. */
  others?: CallHandler;
}

export interface BookingServer {
  /** What becomes of the next saves, in order; the ones after them are answered. */
  next: (...fates: Fate[]) => void;
  reads: (mode: Reads) => void;
  /** How many reads it was asked for. */
  reading: () => number;
  bookings: () => number;
  /** The clientRequestId of every save sent. */
  ids: () => string[];
  /** The answer to the held save arrives. */
  answer: () => Promise<void>;
}

/** A form that records money, as the six cases drive it. */
export interface MoneyForm {
  server: BookingServer;
  ui: () => ReactElement;
  /** The button's words: when it may be pressed, and while a save is on its way. */
  words: { save: string; saving: string };
  fill: () => Promise<void>;
  /** Fails unless the entry is as `fill` left it. */
  filled: () => void;
  /** Fails unless the open form was told the booking, once. */
  told: () => void;
  /** What a form opened again says of the lost save, when that is something else. */
  found?: () => void;
}

/** What a form of packages says of one, admin or sales. */
export type MadePackage = Pick<
  SubscriptionView,
  'package' | 'duration' | 'lessons_total' | 'price' | 'currency' | 'starts_on' | 'status' | 'paid'
>;

/** A form that makes packages, each of the length that is chosen on it. */
export interface PackageForm extends MoneyForm {
  /** The packages made so far, as the server has them: a test may change them there. */
  made: MadePackage[];
}
