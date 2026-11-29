import type { NotificationEntryView } from '@ab/shared';

export type RuleKey = NotificationEntryView['key'];

/** Family ON asks inline under its row; typed OFF uses a bottom sheet. */
export type OpenAsk = { key: RuleKey; kind: 'family' | 'typed' } | null;

export interface ToggleFailure {
  failure: unknown;
  key: RuleKey;
  /** The word typed in the sheet; undefined when the switch saved without asking. */
  confirmText?: string;
  /** The question open when the save was sent. */
  ask: OpenAsk;
}

/** What a failed save leaves: the question ('keep' leaves it as it is now) and the row error. */
export interface FailureOutcome {
  ask: OpenAsk | 'keep';
  error: string | null;
}
