import { z } from 'zod';
import { crmImportRuleSchema, type CrmImportRule } from '../contracts';
import {
  crmImportFateSchema,
  type CrmImportFate,
  type CrmImportMatch,
} from './import-rows.schemas';
import type { CrmDraftFate, CrmImportDraft } from './import-rows.types';

/** Where a person the platform already has goes under each duplicate rule. */
const KNOWN_AS = z
  .record(crmImportRuleSchema, crmImportFateSchema)
  .readonly()
  .decode({ fill: 'existing', replace: 'existing', skip: 'skipped' });

type Matches = ReadonlyMap<string, CrmImportMatch>;

/** A handle's holder is the person only when the row has no number or the holder has none. */
const handleMatch = (draft: CrmImportDraft, matches: Matches): CrmImportMatch | undefined =>
  draft.handles
    .map((h) => matches.get(`${h.channel}:${h.handle}`))
    .find((m) => m !== undefined && (draft.phone === null || !m.has_phone));

/**
 * docs/77-crm-contacts-review 2.9: a known number decides; else the first handle that may
 * match. crm_contacts_import_apply looks the row up by the same rule, so preview and run agree.
 */
export const matchOf = (draft: CrmImportDraft, matches: Matches): CrmImportMatch | undefined =>
  (draft.phone === null ? undefined : matches.get(`phone:${draft.phone}`)) ??
  handleMatch(draft, matches);

function fateOf(match: CrmImportMatch | undefined, rule: CrmImportRule): CrmImportFate {
  if (match?.refused === true) return 'refused';
  return (match?.contact_id ?? null) === null ? 'created' : KNOWN_AS[rule];
}

const WRITTEN = new Set<CrmImportFate>(['created', 'existing']);

/**
 * Each draft's fate, and whether it can take an owner: only a row that ends on a chat (its own
 * number, or a matched contact's), since the owner is the chat's assignee (review 2.11, 2.19).
 */
export function draftFates(
  drafts: readonly CrmImportDraft[],
  matches: Matches,
  rule: CrmImportRule,
): CrmDraftFate[] {
  return drafts.map((draft) => {
    const match = matchOf(draft, matches);
    const fate = fateOf(match, rule);
    const chat = draft.phone !== null || match?.has_phone === true;
    const contact_id = match?.contact_id ?? null;
    return { row_no: draft.row_no, fate, contact_id, takes_owner: WRITTEN.has(fate) && chat };
  });
}
