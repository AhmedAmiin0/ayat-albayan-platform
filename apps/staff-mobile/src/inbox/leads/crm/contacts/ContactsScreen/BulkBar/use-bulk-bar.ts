import type { CrmBulkResult, CrmContactRow } from '@ab/shared';
import { useState } from 'react';
import { contactWrites } from '@/inbox/leads/crm/contacts/contacts-api';
import { contactErrorText, resultLines } from '@/inbox/leads/crm/contacts/contact-words';
import { useContactsAccess } from '@/inbox/leads/crm/contacts/use-contacts-access';
import { useContactsWrite } from '@/inbox/leads/crm/contacts/use-contacts-write';
import { BULK_TITLES, bulkActions } from './bulk-actions';
import type { BulkBarProps, BulkKind } from './BulkBar.types';
import { NOBODY, useBulkChoices } from './use-bulk-choices';

const idsOf = (rows: readonly CrmContactRow[]): string[] => rows.map((r) => r.id);

/** The other of the two picked contacts: the one that goes into the kept one. */
const otherOf = (rows: readonly CrmContactRow[], kept: string): string =>
  rows.find((r) => r.id !== kept)?.id ?? kept;

/** Each action on the picked contacts; the answer says which were done and which were skipped. */
export function useBulkBar(p: BulkBarProps) {
  const access = useContactsAccess();
  const [open, setOpen] = useState<BulkKind | null>(null);
  const [result, setResult] = useState<CrmBulkResult | null>(null);
  const landed = (answer: CrmBulkResult) => {
    setResult(answer);
    setOpen(null);
    p.onDone();
  };
  const writes = {
    tag: useContactsWrite(contactWrites.bulkTag, landed),
    untag: useContactsWrite(contactWrites.bulkUntag, landed),
    assign: useContactsWrite(contactWrites.bulkAssign, landed),
    list: useContactsWrite(contactWrites.bulkList, landed),
    merge: useContactsWrite(contactWrites.merge, landed),
  };
  const ids = idsOf(p.selected);
  const run: Record<BulkKind, (value: string) => void> = {
    tag: (tag_id) => writes.tag.mutate({ ids, tag_id }),
    untag: (tag_id) => writes.untag.mutate({ ids, tag_id }),
    assign: (v) => writes.assign.mutate({ ids, profile_id: v === NOBODY ? null : v }),
    list: (list_id) => writes.list.mutate({ ids, list_id }),
    merge: (kept) => writes.merge.mutate({ kept_id: kept, merged_id: otherOf(p.selected, kept) }),
  };
  const failed = Object.values(writes).find((w) => w.isError);
  return {
    count: p.selected.length,
    actions: bulkActions(access.can, p.selected.length),
    open,
    title: open === null ? '' : BULK_TITLES[open],
    choices: useBulkChoices({ access, open, selected: p.selected }),
    busy: Object.values(writes).some((w) => w.isPending),
    lines: result === null ? [] : resultLines(result),
    error: failed ? contactErrorText(failed.error) : null,
    show: (kind: BulkKind) => {
      setResult(null);
      setOpen(kind);
    },
    close: () => setOpen(null),
    confirm: (value: string) => (open === null ? undefined : run[open](value)),
  };
}
