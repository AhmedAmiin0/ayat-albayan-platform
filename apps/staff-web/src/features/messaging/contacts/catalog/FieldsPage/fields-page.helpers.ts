import type { CrmField } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { CatalogActions } from '@/features/messaging/contacts/catalog/catalog.types';

const C = t.crm.contacts.common;

/** One field as its list row: its kind and choices, and rename or (un)archive. */
export const fieldItem = (field: CrmField, on: CatalogActions<CrmField>) => ({
  name: field.name,
  details: [C.fieldKind[field.kind], field.choices.join(t.common.listSeparator)],
  archived: field.archived,
  menuLabel: t.common.rowActions.replace('{name}', field.name),
  menu: [
    { id: 'edit', label: t.common.edit, onSelect: () => on.edit(field) },
    {
      id: 'archive',
      label: field.archived ? C.unarchive : C.archive,
      onSelect: () => on.archive(field),
    },
  ],
});
