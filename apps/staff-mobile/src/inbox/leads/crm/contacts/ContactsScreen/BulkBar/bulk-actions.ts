import type { Can } from '@ab/mobile-kit';
import { t } from '@ab/mobile-kit';
import type { BulkKind } from './BulkBar.types';

const B = t.crm.contacts.phone.bulk;

interface BulkAction {
  kind: BulkKind;
  label: string;
  shown: (can: Can, picked: number) => boolean;
}

/** No broadcast here: broadcasts are phase 6. Merging takes exactly two contacts. */
const ACTIONS: readonly BulkAction[] = [
  { kind: 'tag', label: B.addTag, shown: (can) => can('contacts.edit') },
  { kind: 'untag', label: B.removeTag, shown: (can) => can('contacts.edit') },
  {
    kind: 'assign',
    label: B.assign,
    shown: (can) => can('inbox.assign') || can('inbox.claim'),
  },
  { kind: 'list', label: B.list, shown: (can) => can('inbox.lists') },
  { kind: 'merge', label: B.merge, shown: (can, n) => can('contacts.merge') && n === 2 },
];

export const bulkActions = (can: Can, picked: number): BulkAction[] =>
  picked === 0 ? [] : ACTIONS.filter((a) => a.shown(can, picked));

export const BULK_TITLES: Readonly<Record<BulkKind, string>> = {
  tag: B.addTag,
  untag: B.removeTag,
  assign: B.assignTitle,
  list: B.list,
  merge: B.mergeTitle,
};

/** What the sheet says above its choices: a merge keeps one and cannot be undone. */
export const BULK_NOTES: Readonly<Record<BulkKind, readonly string[]>> = {
  tag: [],
  untag: [],
  assign: [],
  list: [],
  merge: [B.mergeNote, B.mergeWarn],
};
