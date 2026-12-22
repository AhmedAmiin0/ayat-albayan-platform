import { counted } from '@ab/core';
import { CRM_BULK_MAX, type CrmBulkResult, type CrmContactRow } from '@ab/shared';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { lastWriteError } from '@/inbox/leads/crm/contacts/contact-errors';
import { reachText, resultHead, skippedLines } from '@/inbox/leads/crm/contacts/contact-words';
import { allShownPicked, atCap } from '@/inbox/leads/crm/contacts/ContactsScreen/selection';
import { useContactsAccess } from '@/inbox/leads/crm/contacts/use-contacts-access';
import { BULK_NOTES, BULK_TITLES, bulkActions } from './bulk-actions';
import type { BulkBarProps, BulkKind } from './BulkBar.types';
import { NOBODY, useBulkChoices } from './use-bulk-choices';
import { useBulkWrites } from './use-bulk-writes';

const B = t.crm.contacts.phone.bulk;

const idsOf = (rows: readonly CrmContactRow[]): string[] => rows.map((r) => r.id);

/** The other of the two picked contacts: the one that goes into the kept one. */
const otherOf = (rows: readonly CrmContactRow[], kept: string): string =>
  rows.find((r) => r.id !== kept)?.id ?? kept;

/**
 * The names as sent: the answer names each skipped person after the picks are cleared. A person
 * with no name is told by the masked number, as in the list.
 */
const namesOf = (rows: readonly CrmContactRow[]) =>
  new Map(rows.map((r) => [r.id, r.name ?? reachText(r)]));

interface Shown {
  answer: CrmBulkResult;
  names: ReadonlyMap<string, string>;
}

const NO_RESULT = { head: null, skipped: [], open: null };

/** The skipped sheet's button, only when someone was skipped. */
const openWord = (skipped: readonly string[]): string | null =>
  skipped.length === 0 ? null : B.skippedOpen.replace('{n}', String(skipped.length));

/** One line on the bar; the skipped people and why wait in their own sheet. */
function resultOf(shown: Shown | null) {
  if (shown === null) return NO_RESULT;
  const skipped = skippedLines(shown.answer, shown.names);
  return { head: resultHead(shown.answer), skipped, open: openWord(skipped) };
}

type Offer = ReturnType<typeof useBulkChoices>;

const CLOSED = { title: '', notes: [], choices: [], read: undefined };

/** The open action's sheet: its title, what it says, its choices and the read behind them. */
const sheetOf = (open: BulkKind | null, offer: Offer) =>
  open === null
    ? CLOSED
    : {
        title: BULK_TITLES[open],
        notes: BULK_NOTES[open],
        choices: offer.choices[open],
        read: offer.reads[open],
      };

/** Each action on the picked contacts; the answer says which were done and which were skipped. */
export function useBulkBar(p: BulkBarProps) {
  const access = useContactsAccess();
  const [open, setOpen] = useState<BulkKind | null>(null);
  const [result, setResult] = useState<Shown | null>(null);
  const [skippedOpen, setSkippedOpen] = useState(false);
  const writes = useBulkWrites((answer) => {
    setResult({ answer, names: namesOf(p.selected) });
    setOpen(null);
    p.onDone();
  });
  const all = Object.values(writes);
  const ids = idsOf(p.selected);
  const run: Record<BulkKind, (value: string) => void> = {
    tag: (tag_id) => writes.tag.mutate({ ids, tag_id }),
    untag: (tag_id) => writes.untag.mutate({ ids, tag_id }),
    assign: (v) => writes.assign.mutate({ ids, profile_id: v === NOBODY ? null : v }),
    list: (list_id) => writes.list.mutate({ ids, list_id }),
    merge: (kept) => writes.merge.mutate({ kept_id: kept, merged_id: otherOf(p.selected, kept) }),
  };
  return {
    countText: counted(B.pickedCount, p.selected.length),
    shownLabel: allShownPicked(p.selected, p.shown) ? B.unselectShown : B.selectShown,
    capText: atCap(p.selected) ? B.max.replace('{n}', String(CRM_BULK_MAX)) : null,
    actions: bulkActions(access.can, p.selected.length),
    open,
    sheet: sheetOf(open, useBulkChoices({ access, open, selected: p.selected })),
    busy: all.some((w) => w.isPending),
    result: resultOf(result),
    skippedOpen,
    openSkipped: () => setSkippedOpen(true),
    closeSkipped: () => setSkippedOpen(false),
    error: lastWriteError(all),
    show: (kind: BulkKind) => {
      setResult(null);
      all.forEach((w) => w.reset());
      setOpen(kind);
    },
    close: () => setOpen(null),
    confirm: (value: string) => (open === null ? undefined : run[open](value)),
  };
}
