import type { GenderRuleView } from '@ab/settings';
import type { ConfigChange } from '@/common/configuration/config-store/config-store.types';

/** One answer of the page as it is stored. */
export interface StoredAnswer<T> {
  key: string;
  value: T;
  version: number;
  changed: GenderRuleView['changed'];
}

export interface StoredRule {
  rule: StoredAnswer<boolean>;
  second: StoredAnswer<number> | null;
}

/** What a save would write, and what it means. */
export interface RulePlan {
  /** Somebody saved another answer after the page was read. */
  isStale: boolean;
  needsSecondYes: boolean;
  writes: ConfigChange[];
  /** The answers that differ, for the log; empty when everything stays as it stood. */
  before: Record<string, boolean | number>;
  after: Record<string, boolean | number>;
}
