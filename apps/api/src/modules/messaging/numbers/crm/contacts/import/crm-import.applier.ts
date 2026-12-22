import { draftFates, type CrmDraftFate, type CrmImportOwner } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import {
  chunks,
  CrmImportRowsRepo,
  CrmImportsRepo,
  REPEATED,
  type CrmHeldRow,
} from '@/modules/messaging/numbers/crm/contacts/store';
import type { CrmPlanned } from './import.types';
import { applyRows, ownersByTurn } from './rows';

/** crm_contacts_import_apply takes at most this many rows a call. */
const CHUNK = 200;

/**
 * Whether a row is sent an owner: by turns only a row that takes one; a named owner goes to every
 * row that ends on a chat, and the SQL claim keeps a contact somebody else owns.
 */
const sentOwner = (f: CrmDraftFate, owner: CrmImportOwner): boolean =>
  owner.kind === 'auto' ? f.takes_turn : f.takes_owner;

const heldOf = ({ plan }: CrmPlanned): CrmHeldRow[] => [
  ...plan.invalid.map((r) => ({ row_no: r.row_no, state: 'invalid' as const, reason: r.reason })),
  ...plan.repeated.map((row_no) => ({ row_no, state: 'skipped' as const, reason: REPEATED })),
];

/** The file's tag names and the one typed in the wizard: only these are looked up. */
const tagNamesOf = ({ plan, settings }: CrmPlanned): string[] => [
  ...new Set([
    ...plan.drafts.flatMap((d) => d.tag_names),
    ...(settings.tag_name === null ? [] : [settings.tag_name]),
  ]),
];

/**
 * One run's writes: the held-back rows first, then the drafts in chunks one after another (each
 * locks its rows; SQL skips a row already done). Tags named in the file or the wizard are found
 * or made by the import with no tags.manage (crm_contacts_import_tags). Owners, by turns too, go
 * only to rows that end on a chat (draftFates, docs/77-crm-contacts-plan).
 */
@Injectable()
export class CrmImportApplier {
  constructor(
    private readonly imports: CrmImportsRepo,
    private readonly rows: CrmImportRowsRepo,
  ) {}

  async apply(planned: CrmPlanned, serverNow: Date): Promise<void> {
    const { record, settings, plan } = planned;
    const [tags, turns] = await Promise.all([
      this.imports.tags(tagNamesOf(planned), record.created_by),
      settings.owner.kind === 'auto' ? this.imports.turns() : Promise.resolve([]),
    ]);
    const people = turns.map((t) => ({
      ...{ id: t.profile_id, available: t.available, lastAssignedAt: t.last_assigned_at },
    }));
    const fates = draftFates(plan.drafts, planned.matches, settings.rule);
    const rows = fates.flatMap((f) => (sentOwner(f, settings.owner) ? [f.row_no] : []));
    const owners = ownersByTurn({ rows, owner: settings.owner, people, serverNow });
    await this.rows.hold(record.id, heldOf(planned));
    const tagForAll = settings.tag_id ?? tags.get(settings.tag_name ?? '') ?? null;
    const tagFor = (name: string) => tags.get(name);
    const applied = applyRows({ drafts: plan.drafts, tagFor, tagForAll, owners });
    const by = record.created_by;
    await chunks(applied, CHUNK).reduce<Promise<unknown>>(
      (before, chunk) => before.then(() => this.imports.apply({ id: record.id, rows: chunk, by })),
      Promise.resolve(),
    );
  }
}
