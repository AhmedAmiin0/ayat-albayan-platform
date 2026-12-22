import { crmSavedViewsQuery } from '@ab/client-core';
import type { CrmSavedView } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert } from 'react-native';
import { t } from '@ab/mobile-kit';
import type { ActionRow } from '@/inbox/leads/crm/contacts/parts/ActionRows/ActionRows.types';
import { catalogCalls, catalogWrites } from '@/inbox/leads/crm/contacts/contacts-api';
import { lastWriteError } from '@/inbox/leads/crm/contacts/contact-errors';
import { useContactsWrite } from '@/inbox/leads/crm/contacts/use-contacts-write';
import type { ViewSheetProps } from './ViewSheet.types';

const V = t.crm.contacts.phone.views;

interface ViewActions {
  rename: (view: CrmSavedView) => void;
  remove: (view: CrmSavedView) => void;
}

/** A saved view with rename and delete. */
const viewRow = (view: CrmSavedView, act: ViewActions): ActionRow => ({
  key: view.id,
  title: view.name,
  actions: [
    {
      key: 'rename',
      label: t.common.edit,
      spoken: V.renameOne.replace('{name}', view.name),
      variant: 'ghost',
      onPress: () => act.rename(view),
    },
    {
      key: 'delete',
      label: t.common.delete,
      spoken: V.deleteOne.replace('{name}', view.name),
      variant: 'danger',
      onPress: () => act.remove(view),
    },
  ],
});

/** The native question first: a deleted view cannot be brought back. */
const askRemove = (view: CrmSavedView, remove: () => void): void =>
  Alert.alert(V.deleteTitle, V.deleteBody.replace('{name}', view.name), [
    { text: t.common.cancel, style: 'cancel' },
    { text: t.common.delete, style: 'destructive', onPress: remove },
  ]);

/**
 * Save the current filters under a name, rename one, delete one: every view is the viewer's. The
 * sheet mounts afresh on each opening (its key), so an old refusal never greets the next visit.
 */
export function useViewSheet(p: ViewSheetProps) {
  const views = useQuery({ ...crmSavedViewsQuery(catalogCalls), enabled: p.open });
  const [name, setName] = useState('');
  const [renaming, setRenaming] = useState<CrmSavedView | null>(null);
  const done = () => {
    setName('');
    setRenaming(null);
  };
  const add = useContactsWrite(catalogWrites.addView, done);
  const rename = useContactsWrite(catalogWrites.renameView, done);
  const remove = useContactsWrite(catalogWrites.removeView, p.onRemoved);
  const startRename = (view: CrmSavedView) => {
    setRenaming(view);
    setName(view.name);
  };
  const save = () => {
    const text = name.trim();
    if (text === '') return;
    if (renaming) rename.mutate({ id: renaming.id, patch: { name: text } });
    else add.mutate({ name: text, filters: p.filters });
  };
  return {
    rows: (views.data?.items ?? []).map((v) =>
      viewRow(v, { rename: startRename, remove: (x) => askRemove(x, () => remove.mutate(x.id)) }),
    ),
    name,
    setName,
    renaming: renaming !== null,
    busy: add.isPending || rename.isPending || remove.isPending,
    error: lastWriteError([add, rename, remove]),
    save,
    cancelRename: done,
  };
}
