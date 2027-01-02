import type { AttemptState, ClosedBy, ExtraPct } from './attempt.schemas';

/** How long an attempt may take; `minutes` is null without a clock. */
export interface AttemptClock {
  minutes: number | null;
  extra_pct: ExtraPct;
  closes_at: string | null;
}

export interface GivenTerms {
  opens_at: string;
  closes_at: string | null;
  tries: number;
  minutes: number | null;
  stopped_at: string | null;
}

/** One child's own terms; null = as given to everybody. */
export interface OwnTerms {
  closes_at: string | null;
  tries: number | null;
  extra_pct: ExtraPct;
  taken_off_at: string | null;
}

export interface StartFacts {
  giving: GivenTerms;
  line: OwnTerms;
  tries_used: number;
  now: string;
}

export interface SentTime {
  made_at: string;
  now: string;
  ends_at: string | null;
  closed_by: ClosedBy | null;
}

export interface TriedAttempt {
  state: AttemptState;
  points: number | null;
  out_of: number;
}
