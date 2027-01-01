import * as fc from 'fast-check';
import type { Step } from './money-runs.types';

const plain = (...kinds: Step['kind'][]) =>
  fc.constantFrom(...kinds).map((kind): Step => ({ kind }));

/** Pressing and answering come often: only what is sent can go wrong. */
const step: fc.Arbitrary<Step> = fc.oneof(
  { weight: 6, arbitrary: plain('press', 'pressTwice') },
  {
    weight: 6,
    arbitrary: plain(
      'answered',
      'answeredAndPressed',
      'lost',
      'neverArrives',
      'arrivesLater',
      'lateOnesArrive',
    ),
  },
  { weight: 4, arbitrary: plain('close', 'open') },
  { weight: 2, arbitrary: plain('readsFail', 'read') },
  { weight: 1, arbitrary: plain('anHour') },
  {
    weight: 2,
    arbitrary: fc.constantFrom(40, 60).map((amount): Step => ({ kind: 'enter', amount })),
  },
  { weight: 1, arbitrary: fc.constant<Step>({ kind: 'colleague', amount: 25 }) },
);

export const steps: fc.Arbitrary<Step[]> = fc.array(step, { minLength: 4, maxLength: 24 });
