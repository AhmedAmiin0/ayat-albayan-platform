import type { CrmImportDraft } from '@ab/shared';
import type { CrmApplyRow } from './apply-row.schemas';

/** The import tag for everyone, then each of the file's own tags, by their folded name. */
interface ApplyInput {
  drafts: readonly CrmImportDraft[];
  tagFor: (name: string) => string | undefined;
  tagForAll: string | null;
  owners: ReadonlyMap<number, string | null>;
}

/** Tag names compare as the unique index does: lower case, outer spaces trimmed. */
export const foldTag = (name: string): string => name.trim().toLowerCase();

/** One crm_contacts_import_apply row per draft (a repeated row was folded into its first). */
export function applyRows({ drafts, tagFor, tagForAll, owners }: ApplyInput): CrmApplyRow[] {
  return drafts.map((d) => ({
    row_no: d.row_no,
    phone: d.phone,
    name: d.name,
    handles: d.handles,
    values: d.values,
    tag_ids: [
      ...new Set([
        ...(tagForAll === null ? [] : [tagForAll]),
        ...d.tag_names.flatMap((n) => tagFor(foldTag(n)) ?? []),
      ]),
    ],
    note: d.note,
    owner: owners.get(d.row_no) ?? null,
  }));
}
