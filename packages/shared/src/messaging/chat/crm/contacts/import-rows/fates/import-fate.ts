import { z } from 'zod';
import { crmImportRuleSchema, type CrmImportRule } from '../../contracts';
import {
  crmImportFateSchema,
  type CrmImportFate,
  type CrmImportMatch,
} from '../import-rows.schemas';
import type { CrmDraftFate, CrmImportDraft } from '../import-rows.types';

/** Where a person the platform already has goes under each duplicate rule. */
const KNOWN_AS = z
  .record(crmImportRuleSchema, crmImportFateSchema)
  .readonly()
  .decode({ fill: 'existing', replace: 'existing', skip: 'skipped' });

/** Whether a row on a contact that already has an owner still takes a turn under each rule. */
const OWNED_TURN = z
  .record(crmImportRuleSchema, z.boolean())
  .readonly()
  .decode({ fill: false, replace: true, skip: false });

type Matches = ReadonlyMap<string, CrmImportMatch>;
/** Handle-only contacts an earlier row of the file gave its new number. */
type Gained = ReadonlySet<string>;

const holdsPhone = (m: CrmImportMatch, gained: Gained): boolean =>
  m.has_phone || (m.contact_id !== null && gained.has(m.contact_id));

/** A handle's holder is the person only when the row has no number or the holder has none. */
const handleMatch = (draft: CrmImportDraft, matches: Matches, gained: Gained) =>
  draft.handles
    .map((h) => matches.get(`${h.channel}:${h.handle}`))
    .find((m) => m !== undefined && (draft.phone === null || !holdsPhone(m, gained)));

/**
 * docs/77-crm-contacts-plan: a known number decides; else the first handle that may
 * match. crm_contacts_import_apply looks the row up by the same rule, so preview and run agree.
 */
const matchOf = (draft: CrmImportDraft, matches: Matches, gained: Gained) =>
  (draft.phone === null ? undefined : matches.get(`phone:${draft.phone}`)) ??
  handleMatch(draft, matches, gained);

const refusedFor = (match: CrmImportMatch | undefined): boolean =>
  match?.refused === true || match?.own_number === true;

function fateOf(match: CrmImportMatch | undefined, rule: CrmImportRule): CrmImportFate {
  if (refusedFor(match)) return 'refused';
  return (match?.contact_id ?? null) === null ? 'created' : KNOWN_AS[rule];
}

/** The contact a row with a new number gives that number to: a handle-only match it keeps. */
const gainedBy = (draft: CrmImportDraft, match: CrmImportMatch | undefined, fate: CrmImportFate) =>
  draft.phone !== null &&
  fate === 'existing' &&
  match?.has_phone === false &&
  match.contact_id !== null
    ? [match.contact_id]
    : [];

const WRITTEN = new Set<CrmImportFate>(['created', 'existing']);

const endsOnChat = (draft: CrmImportDraft, match: CrmImportMatch | undefined): boolean =>
  draft.phone !== null || match?.has_phone === true;

const takesTurn = (match: CrmImportMatch | undefined, rule: CrmImportRule): boolean =>
  match?.has_owner !== true || OWNED_TURN[rule];

function fateRow(draft: CrmImportDraft, match: CrmImportMatch | undefined, rule: CrmImportRule) {
  const fate = fateOf(match, rule);
  const takes_owner = WRITTEN.has(fate) && endsOnChat(draft, match);
  const contact_id = match?.contact_id ?? null;
  const takes_turn = takes_owner && takesTurn(match, rule);
  return { row_no: draft.row_no, fate, contact_id, takes_owner, takes_turn };
}

/**
 * Each draft's fate, in file order, and whether it can take an owner: only a row that ends on a
 * chat (its own number, or a matched contact's), since the owner is the chat's assignee. Under
 * fill a contact that already has an owner takes no turn of the automatic distribution.
 */
export function draftFates(
  drafts: readonly CrmImportDraft[],
  matches: Matches,
  rule: CrmImportRule,
): CrmDraftFate[] {
  const gained = new Set<string>();
  return drafts.map((draft) => {
    const match = matchOf(draft, matches, gained);
    const row = fateRow(draft, match, rule);
    for (const id of gainedBy(draft, match, row.fate)) gained.add(id);
    return row;
  });
}
