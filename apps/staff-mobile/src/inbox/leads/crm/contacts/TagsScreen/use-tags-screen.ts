import { crmTagsQuery } from '@ab/client-core';
import type { CrmTag } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { catalogCalls, catalogWrites } from '@/inbox/leads/crm/contacts/contacts-api';
import { catalogList } from '@/inbox/leads/crm/contacts/parts/CatalogList';
import { useCatalogScreen } from '@/inbox/leads/crm/contacts/use-catalog-screen';
import { useContactsWrite } from '@/inbox/leads/crm/contacts/use-contacts-write';
import { formOf } from './tag-form';
import { tagRow } from './tag-rows';
import { useTagDraft } from './use-tag-draft';

const WORDS = {
  empty: t.crm.contacts.phone.tags.none,
  failed: t.crm.contacts.phone.tagsScreen.loadFailed,
};

/**
 * Create, rename, recolour and archive tags (tags.manage). A rename opens in a sheet; archiving
 * is its own write, so it never wipes a form being typed. Archived tags stay on their contacts.
 */
export function useTagsScreen() {
  const { access, back } = useCatalogScreen();
  const allowed = access.can('tags.manage');
  const tags = useQuery({ ...crmTagsQuery(catalogCalls), enabled: allowed });
  const fresh = useTagDraft();
  const change = useTagDraft();
  const [editing, setEditing] = useState<CrmTag | null>(null);
  const add = useContactsWrite(catalogWrites.addTag, fresh.reset);
  const edit = useContactsWrite(catalogWrites.editTag, () => setEditing(null));
  const archive = useContactsWrite(catalogWrites.editTag);
  const open = (tag: CrmTag) => {
    edit.reset();
    change.load(tag);
    setEditing(tag);
  };
  const flip = (tag: CrmTag) => archive.mutate({ id: tag.id, patch: { archived: !tag.archived } });
  const saveNew = () => {
    const name = fresh.name.trim();
    if (name !== '') add.mutate({ name, color: fresh.tone });
  };
  const saveEdit = () => {
    const name = change.name.trim();
    if (editing !== null && name !== '')
      edit.mutate({ id: editing.id, patch: { name, color: change.tone } });
  };
  const close = () => setEditing(null);
  return {
    allowed,
    back,
    list: catalogList({
      read: tags,
      rows: (tags.data?.items ?? []).map((tag) => tagRow(tag, { edit: open, archive: flip })),
      words: WORDS,
      archive,
    }),
    create: formOf({ draft: fresh, write: add, editing: false, onSave: saveNew, onCancel: close }),
    sheet: {
      open: editing !== null,
      onClose: close,
      form: formOf({
        draft: change,
        write: edit,
        editing: true,
        onSave: saveEdit,
        onCancel: close,
      }),
    },
  };
}
