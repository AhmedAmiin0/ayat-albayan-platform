import type { FakePolicyInput } from '@/modules/messaging/notification-rules/policy/policy.fakes';

export type Step = 'print' | 'store' | 'tell' | 'ready';

export interface World {
  row: { status: string; round: number; from: Date; path: string | null; error: string | null };
  /** The dedup keys in the messages table. */
  sent: Set<string>;
  /** What was printed and what was stored, in order: the text of the report at that moment. */
  printed: string[];
  stored: string[];
  /** The report's text now. */
  text: string;
  breaks: Set<Step>;
}

/** Wraps a part of the world, as mortal() does. */
export type Through = <T extends object>(part: T) => T;

export interface ProcessOptions {
  rules?: FakePolicyInput | undefined;
  through?: Through;
}
