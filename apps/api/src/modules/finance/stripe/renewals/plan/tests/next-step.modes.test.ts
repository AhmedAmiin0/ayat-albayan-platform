import { describe, expect, it } from 'vitest';
import { nextStep } from '@/modules/finance/stripe/renewals/plan/next-step';
import type { Answer, StepInput } from '@/modules/finance/stripe/renewals/renewals.types';
import {
  ago,
  aLink,
  aRow,
  aStep,
  aText,
} from '@/modules/finance/stripe/renewals/tests/renewal.builder';

const STATES = ['waiting', 'link_sent', 'notice_sent', 'reply_sent', 'closed'];
const ANSWERS: (Answer | null)[] = [
  null,
  aText(),
  ...(['stop', 'file', 'paid', 'no', 'voice'] as const).map((kind) => ({ kind })),
];
const ARRIVALS = ['pending', 'arrived', 'held_back', 'failed', null] as const;
const HOURS = [1, 5, 60, 400];

/** Every state with every answer, arrival and age. */
function steps(mode: StepInput['mode']): string[] {
  const inputs = STATES.flatMap((state) =>
    ANSWERS.flatMap((answer) =>
      ARRIVALS.flatMap((arrival) =>
        HOURS.map((hours) => ({
          row: aRow({ state, found_at: ago(hours), changed_at: ago(hours) }),
          sent: { link: arrival, notice: arrival, reply: arrival },
          link: aLink(),
          answer,
          mode,
        })),
      ),
    ),
  );
  return [...new Set(inputs.map((input) => nextStep(aStep(input)).do))];
}

describe('nextStep by mode', () => {
  const sends = (mode: StepInput['mode']) => steps(mode).filter((s) => s.startsWith('send_'));

  it('on: every message can go', () => {
    expect(sends('on').toSorted()).toEqual(['send_link', 'send_notice', 'send_reply']);
  });

  it.each(['off', 'blocked'] as const)('%s: no state gives a send step', (mode) => {
    expect(sends(mode)).toEqual([]);
  });

  it.each(['off', 'blocked'] as const)('%s: a link that is out is still followed', (mode) => {
    const row = aRow({ state: 'link_sent' });
    const paid = nextStep(aStep({ mode, row, link: aLink({ status: 'paid' }) }));
    expect(paid).toEqual({ do: 'close', why: 'paid' });
    const over = nextStep(aStep({ mode, row, link: aLink({ expires_at: ago(2) }) }));
    expect(over).toEqual({ do: 'close', why: 'unpaid', tell: 'unpaid' });
  });
});
