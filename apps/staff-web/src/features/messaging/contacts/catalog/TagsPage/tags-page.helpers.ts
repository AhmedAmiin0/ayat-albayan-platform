import { counted } from '@ab/core';
import type { CrmTag } from '@ab/shared';
import { t } from '@ab/web-kit';
import { toneStyle } from '@/features/messaging/contacts/api';
import type { CatalogActions } from '@/features/messaging/contacts/catalog/catalog.types';

const C = t.crm.contacts.common;

/** One tag as its list row: on its tone, its count, and rename or (un)archive. */
export const tagItem = (tag: CrmTag, on: CatalogActions<CrmTag>) => ({
  name: tag.name,
  tone: toneStyle(tag.color),
  details: [counted(t.crm.contacts.web.tags.contacts, tag.contacts)],
  archived: tag.archived,
  menuLabel: t.common.rowActions.replace('{name}', tag.name),
  menu: [
    { id: 'edit', label: t.common.edit, onSelect: () => on.edit(tag) },
    {
      id: 'archive',
      label: tag.archived ? C.unarchive : C.archive,
      onSelect: () => on.archive(tag),
    },
  ],
});
