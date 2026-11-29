import type { IntegrationConfigItem, IntegrationKey } from '@ab/catalog';
import type { IntegrationDraft } from '@/features/platform/integrations/integrations-form';

/** Typed values that are not saved yet: plain diffs and typed secrets, keyed by integration key. */
export type HeldIntegrationDrafts = Partial<Record<IntegrationKey, string>>;

/** Held above the tabs so a tab switch keeps them, like the rule drafts. */
export interface IntegrationDrafts {
  values: HeldIntegrationDrafts;
  /** Stores a key's typed value; null drops it (saved, cleared, or typed back). */
  put: (key: IntegrationKey, value: string | null) => void;
  /** A form edit over these items: only real diffs are kept. */
  putPlain: (items: readonly IntegrationConfigItem[], next: IntegrationDraft) => void;
  /** The keys with an unsaved value, in registry order. */
  keys: readonly IntegrationKey[];
}

export interface PlainEdit {
  items: readonly IntegrationConfigItem[];
  next: IntegrationDraft;
}
