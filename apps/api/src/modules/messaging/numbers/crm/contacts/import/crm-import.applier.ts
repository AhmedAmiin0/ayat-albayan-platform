import type { CrmImportDraft } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import {
  chunks,
  CrmImportRowsRepo,
  CrmImportsRepo,
  CrmTagsRepo,
  REPEATED,
  type CrmHeldRow,
} from '@/modules/messaging/numbers/crm/contacts/store';
import type { CrmPlanned } from './import.types';
import { applyRows, foldTag, ownersByTurn } from './rows';

/** crm_contacts_import_apply takes at most this many rows a call. */
const CHUNK = 200;
/** tags.name's check: 1–60 characters once trimmed. */
const TAG_MAX = 60;
const usable = (name: string): boolean => name.trim().length >= 1 && name.trim().length <= TAG_MAX;

const heldOf = ({ plan }: CrmPlanned): CrmHeldRow[] => [
  ...plan.invalid.map((r) => ({ row_no: r.row_no, state: 'invalid' as const, reason: r.reason })),
  ...plan.repeated.map((row_no) => ({ row_no, state: 'skipped' as const, reason: REPEATED })),
];

/**
 * One run's writes: the held-back rows first, then the drafts in chunks one after another (each
 * locks its rows; SQL skips a row already done). The file's new tag names are made by the import
 * with no tags.manage; an existing tag is reused by the unique index's fold.
 */
@Injectable()
export class CrmImportApplier {
  constructor(
    private readonly imports: CrmImportsRepo,
    private readonly rows: CrmImportRowsRepo,
    private readonly tags: CrmTagsRepo,
  ) {}

  async apply(planned: CrmPlanned, serverNow: Date): Promise<void> {
    const { record, settings, plan } = planned;
    const [tagIds, turns] = await Promise.all([
      this.tagIds(plan.drafts, record.created_by),
      settings.owner.kind === 'auto' ? this.imports.turns() : Promise.resolve([]),
    ]);
    const people = turns.map((t) => ({
      ...{ id: t.profile_id, available: t.available, lastAssignedAt: t.last_assigned_at },
    }));
    const rows = plan.drafts.map((d) => d.row_no);
    const owners = ownersByTurn({ rows, owner: settings.owner, people, serverNow });
    await this.rows.hold(record.id, heldOf(planned));
    const tagFor = (fold: string) => tagIds.get(fold);
    const applied = applyRows({ drafts: plan.drafts, tagFor, tagForAll: settings.tag_id, owners });
    const by = record.created_by;
    await chunks(applied, CHUNK).reduce<Promise<unknown>>(
      (before, chunk) => before.then(() => this.imports.apply({ id: record.id, rows: chunk, by })),
      Promise.resolve(),
    );
  }

  private async tagIds(drafts: readonly CrmImportDraft[], by: string) {
    const named = new Map(
      drafts.flatMap((d) => d.tag_names.filter(usable).map((n) => [foldTag(n), n.trim()] as const)),
    );
    if (named.size === 0) return new Map<string, string>();
    const known = new Map((await this.tags.all()).map((t) => [foldTag(t.name), t.id]));
    const missing = [...named].filter(([fold]) => !known.has(fold)).map(([, name]) => name);
    const made = await this.tags.createMany(missing, by);
    return new Map([...known, ...made.map((t) => [foldTag(t.name), t.id] as const)]);
  }
}
