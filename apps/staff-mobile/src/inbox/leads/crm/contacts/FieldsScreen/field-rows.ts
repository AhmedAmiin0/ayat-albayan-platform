import type { CrmField } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { manageActions } from '@/inbox/leads/crm/contacts/parts/ActionRows';
import type { ActionRow } from '@/inbox/leads/crm/contacts/parts/ActionRows/ActionRows.types';

const F = t.crm.contacts.phone.fieldsScreen;

const lineOf = (f: CrmField): string =>
  [
    t.crm.contacts.common.fieldKinds[f.kind],
    ...(f.choices.length > 0 ? [f.choices.join(t.common.listSeparator)] : []),
    ...(f.archived ? [F.archived] : []),
  ].join(' · ');

interface FieldActs {
  edit: (field: CrmField) => void;
  archive: (field: CrmField) => void;
}

export const fieldRow = (field: CrmField, act: FieldActs): ActionRow => ({
  key: field.id,
  title: field.name,
  detail: lineOf(field),
  actions: manageActions({
    name: field.name,
    archived: field.archived,
    words: F,
    onEdit: () => act.edit(field),
    onArchive: () => act.archive(field),
  }),
});
