import type { WorkFinish } from '@/common/jobs/work/work.types';
import type { TryOutcome, Verdict, VerdictFacts } from './turn.types';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const REST_MS = MINUTE / 2;
const REST_CAP_MS = 5 * MINUTE;
/** So many refusals, or a day of them, end an item: whoever waits for it must hear of it. */
const MAX_WAITS = 50;
/** Fewer refusals than these are no day of them: the worker was away in between. */
const DAY_OF_WAITS = 10;
/** How often `gaveUp` itself may fail before the item ends all the same. */
export const GIVE_UP_TRIES = 10;

type Outcomes = { [S in TryOutcome['state']]: Extract<TryOutcome, { state: S }> };
type Rules = { [S in TryOutcome['state']]: (outcome: Outcomes[S], facts: VerdictFacts) => Verdict };

const spread = (ms: number, random: () => number): number => Math.round(ms * (0.5 + random()));

const triesOf = (pausesMs: readonly number[]): number => pausesMs.length + 1;

/** `first_due_at` starts again at the first refusal. */
const refusedTooLong = ({ item, now }: VerdictFacts): boolean =>
  item.waits + 1 >= MAX_WAITS ||
  (item.waits + 1 >= DAY_OF_WAITS && now.getTime() - Date.parse(item.first_due_at) >= DAY);

/** 30 s after the first refusal in a row, doubling to 5 min. */
export const restMs = (refusals: number): number =>
  Math.min(REST_CAP_MS, REST_MS * 2 ** (refusals - 1));

/** Longer than any rest: the host's clock was set back meanwhile, so the rest is over. */
export const stillRests = (until: number, now: Date): boolean => {
  const left = until - now.getTime();
  return left > 0 && left <= REST_CAP_MS;
};

/** Every try was started and none ended: the process died each time, so it is not tried again. */
export const startsTooLate = (item: { tries: number }, pausesMs: readonly number[]): boolean =>
  item.tries > triesOf(pausesMs);

const RULES: Rules = {
  done: (o) => o,
  planned: (o) => o,
  returned: (o) => o,
  failed: ({ code }) => ({ state: 'give_up', code }),
  later: ({ code }, facts) =>
    refusedTooLong(facts)
      ? { state: 'give_up', code }
      : { state: 'later', code, wait_ms: facts.restMs },
  threw: ({ code }, { item, pausesMs, random }) => {
    const pause = pausesMs[item.tries - 1];
    return pause === undefined
      ? { state: 'give_up', code }
      : { state: 'retry', code, wait_ms: spread(pause, random) };
  },
};

function ruleOf<S extends TryOutcome['state']>(state: S, outcome: Outcomes[S], f: VerdictFacts) {
  return RULES[state](outcome, f);
}

export const verdictOf = (outcome: TryOutcome, facts: VerdictFacts): Verdict =>
  ruleOf(outcome.state, outcome, facts);

/** The taker could not set its thing to failed: only that is tried again, then the item ends. */
export function giveUpFailed(code: string, { item, pausesMs, random }: VerdictFacts): WorkFinish {
  return item.tries >= triesOf(pausesMs) + GIVE_UP_TRIES
    ? { state: 'failed', code }
    : { state: 'retry', code, wait_ms: spread(MINUTE, random) };
}
