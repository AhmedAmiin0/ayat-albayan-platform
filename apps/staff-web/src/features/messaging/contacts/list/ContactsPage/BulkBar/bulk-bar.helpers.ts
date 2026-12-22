import type { Permission } from '@ab/catalog';
import { counted } from '@ab/core';
import type { ChatList, CrmBulkResult, CrmContactRow, CrmInboxPerson, CrmTag } from '@ab/shared';
import { t } from '@ab/web-kit';
import { contactName } from '@/features/messaging/contacts/api';
import {
  BULK_ACTIONS,
  pickActionSchema,
  type BulkAction,
  type PickAction,
} from './bulk-action.schemas';
import type { BulkResultView, PickOption } from './BulkBar.types';

const B = t.crm.contacts.web.bulk;
const SKIP = t.crm.contacts.common.skip;

/** The assign picker's 'nobody' choice: it hands the chats back (inbox.assign). */
export const NOBODY = 'nobody';

type Can = (key: Permission) => boolean;

const SHOWN: Readonly<Record<BulkAction, (can: Can, count: number) => boolean>> = {
  addTag: (can) => can('contacts.edit'),
  removeTag: (can) => can('contacts.edit'),
  assign: (can) => can('inbox.assign') || can('inbox.claim'),
  list: (can) => can('inbox.lists'),
  merge: (can, count) => can('contacts.merge') && count === 2,
};

const LABELS: Readonly<Record<BulkAction, string>> = {
  addTag: B.addTag,
  removeTag: B.removeTag,
  assign: B.assign,
  list: B.addList,
  merge: B.merge,
};

/** The actions the viewer holds the key of; merging needs exactly two picked. */
export const shownActions = (can: Can, count: number) =>
  BULK_ACTIONS.filter((action) => SHOWN[action](can, count)).map((action) => ({
    action,
    label: LABELS[action],
  }));

export interface PickSources {
  tags: readonly CrmTag[];
  lists: readonly ChatList[];
  people: readonly CrmInboxPerson[];
  me: string | null;
  can: Can;
}

const named = (items: readonly { id: string; name: string }[]): PickOption[] =>
  items.map((i) => ({ value: i.id, label: i.name }));

function assignOptions({ people, me, can }: PickSources): PickOption[] {
  const self = me === null ? [] : [{ value: me, label: B.me }];
  const others = can('inbox.assign') ? named(people.filter((p) => p.id !== me)) : [];
  const nobody = can('inbox.assign') ? [{ value: NOBODY, label: B.nobody }] : [];
  return [...self, ...others, ...nobody];
}

const OPTIONS: Readonly<Record<PickAction, (s: PickSources) => PickOption[]>> = {
  addTag: (s) => named(s.tags.filter((tag) => !tag.archived)),
  removeTag: (s) => named(s.tags),
  assign: assignOptions,
  list: (s) => named(s.lists.filter((list) => list.auto_rule === null)),
};

const PICK_LABELS: Readonly<Record<PickAction, string>> = {
  addTag: B.pickTag,
  removeTag: B.pickTag,
  assign: B.pickPerson,
  list: B.pickList,
};

export const pickLabel = (action: PickAction): string => PICK_LABELS[action];

export const pickOptions = (action: PickAction, sources: PickSources) => OPTIONS[action](sources);

/** The answer with each skipped id named from the rows picked when it was sent. */
export function resultView(
  result: CrmBulkResult,
  picked: readonly CrmContactRow[],
): BulkResultView {
  const nameOf = (id: string) => contactName(picked.find((p) => p.id === id) ?? { name: null });
  const skipped = result.skipped.map((s) => ({
    id: s.id,
    line: B.skippedRow.replace('{name}', nameOf(s.id)).replace('{reason}', SKIP[s.reason]),
  }));
  return {
    head: counted(B.done, result.done.length),
    skippedHead: counted(B.skipped, skipped.length),
    skipped,
  };
}

/** A merge says merged, or why it was refused (two families, two teachers…). */
export function mergeView(result: CrmBulkResult): BulkResultView {
  const refusal = result.skipped[0];
  const head =
    refusal === undefined ? B.merged : B.mergeRefused.replace('{reason}', SKIP[refusal.reason]);
  return { head, skippedHead: '', skipped: [] };
}

/** The picker of a picking action: its name and choices; null for merge or no action. */
export function pickerOf(action: BulkAction | null, sources: PickSources) {
  const picking = pickActionSchema.safeParse(action);
  if (!picking.success) return null;
  return {
    action: picking.data,
    label: pickLabel(picking.data),
    options: pickOptions(picking.data, sources),
  };
}
