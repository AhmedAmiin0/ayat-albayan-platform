import { crmTagsQuery } from '@ab/client-core';
import type { CrmTag } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { t, type FilterPill } from '@ab/mobile-kit';
import { backWithin } from '@/core/nav/back-within';
import { useTreeBase } from '@/core/nav/tree-base';
import { catalogCalls, catalogWrites } from '@/inbox/leads/crm/contacts/contacts-api';
import { contactsHref } from '@/inbox/leads/crm/contacts/contact-links';
import { contactErrorText } from '@/inbox/leads/crm/contacts/contact-words';
import { useContactsAccess } from '@/inbox/leads/crm/contacts/use-contacts-access';
import { useContactsWrite } from '@/inbox/leads/crm/contacts/use-contacts-write';
import type { TagFormProps } from './TagForm/TagForm.types';
import { manageActions } from '@/inbox/leads/crm/contacts/parts/ActionRows';
import type { ActionRow } from '@/inbox/leads/crm/contacts/parts/ActionRows/ActionRows.types';

// A colour is never told by colour alone: each tone has its name.
const TONE_NAMES = ['green', 'gold', 'blue', 'pink', 'purple', 'teal'] as const;

/** The six avatar tones by name, in catalog avatarTones order. */
const TONES: FilterPill<string>[] = TONE_NAMES.map((name, i) => ({
  value: String(i),
  label: t.crm.contacts.phone.tagsScreen.tones[name],
}));

const G = t.crm.contacts.phone.tagsScreen;

/** The tone's name, the count and, when so, archived. */
const lineOf = (tag: CrmTag): string =>
  [
    TONES[tag.color]?.label ?? '',
    G.count.replace('{n}', String(tag.contacts)),
    ...(tag.archived ? [G.archived] : []),
  ].join(' · ');

interface TagActs {
  edit: (tag: CrmTag) => void;
  archive: (tag: CrmTag) => void;
}

const tagRow = (tag: CrmTag, act: TagActs): ActionRow => ({
  key: tag.id,
  title: tag.name,
  subtitle: lineOf(tag),
  chip: { label: tag.name, tone: tag.color },
  actions: manageActions({
    name: tag.name,
    archived: tag.archived,
    words: G,
    onEdit: () => act.edit(tag),
    onArchive: () => act.archive(tag),
  }),
});

/** Create, rename, recolour and archive tags (tags.manage); archiving keeps every contact's tag. */
export function useTagsScreen() {
  const access = useContactsAccess();
  const base = useTreeBase();
  const allowed = access.can('tags.manage');
  const tags = useQuery({ ...crmTagsQuery(catalogCalls), enabled: allowed });
  const [editing, setEditing] = useState<CrmTag | null>(null);
  const [name, setName] = useState('');
  const [tone, setTone] = useState(0);
  const reset = () => {
    setEditing(null);
    setName('');
    setTone(0);
  };
  const add = useContactsWrite(catalogWrites.addTag, reset);
  const edit = useContactsWrite(catalogWrites.editTag, reset);
  const failed = [add, edit].find((m) => m.isError);
  const startEdit = (tag: CrmTag) => {
    setEditing(tag);
    setName(tag.name);
    setTone(tag.color);
  };
  const archive = (tag: CrmTag) => edit.mutate({ id: tag.id, patch: { archived: !tag.archived } });
  const save = () => {
    const text = name.trim();
    if (text === '') return;
    if (editing) edit.mutate({ id: editing.id, patch: { name: text, color: tone } });
    else add.mutate({ name: text, color: tone });
  };
  return {
    allowed,
    back: () => backWithin(contactsHref(base)),
    rows: (tags.data?.items ?? []).map((tag) => tagRow(tag, { edit: startEdit, archive })),
    form: {
      name,
      onName: setName,
      tones: TONES,
      tone: String(tone),
      onTone: (v: string) => setTone(Number(v)),
      editing: editing !== null,
      onSave: save,
      onCancel: reset,
      busy: add.isPending || edit.isPending,
      error: failed ? contactErrorText(failed.error) : null,
    } satisfies TagFormProps,
  };
}
