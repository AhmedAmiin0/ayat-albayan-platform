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

/** What the earlier rows of the file did to the contacts they matched. */
interface Earlier {
  gained: Set<string>;
  turned: Set<string>;
}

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

/** crm_contacts_import_apply checks the academy's own numbers first, then teacher-only. */
const HELD_BACK: readonly [(m: CrmImportMatch | undefined) => boolean, CrmImportFate][] = [
  [(m) => m?.own_number === true, 'invalid'],
  [(m) => m?.refused === true, 'refused'],
];

function fateOf(match: CrmImportMatch | undefined, rule: CrmImportRule): CrmImportFate {
  const held = HELD_BACK.find(([test]) => test(match));
  if (held !== undefined) return held[1];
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

const turnedBy = (row: CrmDraftFate): string[] =>
  row.takes_turn && row.contact_id !== null ? [row.contact_id] : [];

const endsOnChat = (draft: CrmImportDraft, match: CrmImportMatch | undefined, gained: Gained) =>
  draft.phone !== null || (match !== undefined && holdsPhone(match, gained));

/** A contact that took a turn earlier in the file has an owner by now, as one that had one. */
const hasOwner = (match: CrmImportMatch | undefined, turned: ReadonlySet<string>): boolean =>
  match !== undefined &&
  (match.has_owner || (match.contact_id !== null && turned.has(match.contact_id)));

interface FateInput {
  draft: CrmImportDraft;
  match: CrmImportMatch | undefined;
  rule: CrmImportRule;
  earlier: Earlier;
}

function fateRow({ draft, match, rule, earlier }: FateInput): CrmDraftFate {
  const fate = fateOf(match, rule);
  const takes_owner = WRITTEN.has(fate) && endsOnChat(draft, match, earlier.gained);
  const contact_id = match?.contact_id ?? null;
  const takes_turn = takes_owner && (!hasOwner(match, earlier.turned) || OWNED_TURN[rule]);
  return { row_no: draft.row_no, fate, contact_id, takes_owner, takes_turn };
}

/**
 * Each draft's fate, in file order, and whether it can take an owner: only a row that ends on a
 * chat (its own number, or a matched contact's, one an earlier row gave it too), since the owner
 * is the chat's assignee. Under fill a contact that already has an owner, or took a turn earlier
 * in the file, takes no turn of the automatic distribution.
 */
export function draftFates(
  drafts: readonly CrmImportDraft[],
  matches: Matches,
  rule: CrmImportRule,
): CrmDraftFate[] {
  const earlier: Earlier = { gained: new Set(), turned: new Set() };
  return drafts.map((draft) => {
    const match = matchOf(draft, matches, earlier.gained);
    const row = fateRow({ draft, match, rule, earlier });
    for (const id of gainedBy(draft, match, row.fate)) earlier.gained.add(id);
    for (const id of turnedBy(row)) earlier.turned.add(id);
    return row;
  });
}
