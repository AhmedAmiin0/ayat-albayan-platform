import type { CrmFieldKind } from '../contracts';

export interface CrmFieldRule {
  kind: CrmFieldKind;
  choices: readonly string[];
}

/** `value` is the canonical text stored for the field (an ISO day, 'true', a choice as defined). */
export type CrmFieldValueResult = { ok: true; value: string } | { ok: false };
