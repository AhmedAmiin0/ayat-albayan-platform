import * as fc from 'fast-check';
import type { FormDriver, FormLine, Step } from './money-runs.types';
import { play } from './play';
import { steps } from './steps';

/** The first request is slow; its form is closed and a colleague pays before the next press. */
const SLOW_FIRST_REQUEST: Step[] = [
  { kind: 'press' },
  { kind: 'arrivesLater' },
  { kind: 'close' },
  { kind: 'colleague', amount: 25 },
  { kind: 'open' },
  { kind: 'press' },
  { kind: 'lateOnesArrive' },
  { kind: 'answered' },
];
/** The first request never arrived; the sum moves by a colleague's payment before the next. */
const COLLEAGUE_PAID: Step[] = [
  { kind: 'press' },
  { kind: 'neverArrives' },
  { kind: 'close' },
  { kind: 'colleague', amount: 25 },
  { kind: 'open' },
  { kind: 'press' },
  { kind: 'answered' },
];
/** Pressed again in the moment of the answer. */
const PRESSED_WITH_THE_ANSWER: Step[] = [{ kind: 'press' }, { kind: 'answeredAndPressed' }];

/** The app forgets the lost payment that the open form had only found. */
const FOUND_AND_AN_HOUR: Step[] = [
  { kind: 'press' },
  { kind: 'close' },
  { kind: 'open' },
  { kind: 'lost' },
  { kind: 'anHour' },
  { kind: 'press' },
  { kind: 'answered' },
];

/** Another amount is entered after an answer that was lost. */
const CORRECTED: Step[] = [
  { kind: 'press' },
  { kind: 'lost' },
  { kind: 'enter', amount: 60 },
  { kind: 'press' },
  { kind: 'answered' },
];

/** Runs known to have booked twice or to have said something untrue: played every time. */
const KNOWN = [
  SLOW_FIRST_REQUEST,
  COLLEAGUE_PAID,
  PRESSED_WITH_THE_ANSWER,
  FOUND_AND_AN_HOUR,
  CORRECTED,
];

/**
 * Plays random runs on a form: presses at any moment, answers that are lost, late or never came,
 * the form closed and opened, the amount changed, a colleague's payment, sums that can not be
 * read, an hour that passes. In every run one wish is booked once at most, a form says only what
 * the server holds, and no booking is told twice.
 */
export const holdsInEveryRun = (
  formOn: (line: FormLine) => FormDriver,
  { runs }: { runs: number },
): Promise<void> =>
  fc.assert(
    fc.property(steps, async (run) => {
      await play(formOn, run);
    }),
    { numRuns: runs, examples: KNOWN.map((run) => [run]) },
  );
