import type { AttemptState, StartRefusal } from './attempt.schemas';
import type { GivenTerms, OwnTerms, StartFacts } from './sitting.types';

/** Her own closing day and tries beat the ones of the giving. */
export const termsOf = (giving: GivenTerms, line: OwnTerms): GivenTerms => ({
  ...giving,
  closes_at: line.closes_at ?? giving.closes_at,
  tries: line.tries ?? giving.tries,
});

const reached = (moment: string | null, now: string): boolean =>
  moment !== null && new Date(moment) <= new Date(now);

const REFUSALS: Readonly<Record<StartRefusal, (facts: StartFacts) => boolean>> = {
  taken_off: ({ line }) => line.taken_off_at !== null,
  stopped: ({ giving }) => giving.stopped_at !== null,
  not_open_yet: ({ giving, now }) => !reached(giving.opens_at, now),
  closed: ({ giving, now }) => reached(giving.closes_at, now),
  no_tries_left: ({ giving, tries_used: used }) => used >= giving.tries,
};

const ORDER = ['taken_off', 'stopped', 'not_open_yet', 'closed', 'no_tries_left'] as const;

/** Why she cannot start a new attempt now; null = she can. An open one is always gone on with. */
export function startRefusal(facts: StartFacts): StartRefusal | null {
  const own = { ...facts, giving: termsOf(facts.giving, facts.line) };
  return ORDER.find((code) => REFUSALS[code](own)) ?? null;
}

/** A void attempt was taken away, so it uses up no try. */
export const triesLeft = (tries: number, states: readonly AttemptState[]): number =>
  Math.max(0, tries - states.filter((state) => state !== 'void').length);
