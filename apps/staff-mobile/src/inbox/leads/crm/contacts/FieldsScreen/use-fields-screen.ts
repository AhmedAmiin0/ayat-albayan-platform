import { crmFieldsQuery } from '@ab/client-core';
import type { CrmField } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { t } from '@ab/mobile-kit';
import { backWithin } from '@/core/nav/back-within';
import { useTreeBase } from '@/core/nav/tree-base';
import { catalogCalls, catalogWrites } from '@/inbox/leads/crm/contacts/contacts-api';
import { contactsHref } from '@/inbox/leads/crm/contacts/contact-links';
import { contactErrorText } from '@/inbox/leads/crm/contacts/contact-words';
import { useContactsAccess } from '@/inbox/leads/crm/contacts/use-contacts-access';
import { useContactsWrite } from '@/inbox/leads/crm/contacts/use-contacts-write';
import { manageActions } from '@/inbox/leads/crm/contacts/parts/ActionRows';
import type { ActionRow } from '@/inbox/leads/crm/contacts/parts/ActionRows/ActionRows.types';
import { useFieldDraft } from './use-field-draft';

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

const fieldRow = (field: CrmField, act: FieldActs): ActionRow => ({
  key: field.id,
  title: field.name,
  subtitle: lineOf(field),
  actions: manageActions({
    name: field.name,
    archived: field.archived,
    words: F,
    onEdit: () => act.edit(field),
    onArchive: () => act.archive(field),
  }),
});

/** Create, rename, add choices and archive fields (fields.manage); a field's kind never changes. */
export function useFieldsScreen() {
  const access = useContactsAccess();
  const base = useTreeBase();
  const allowed = access.can('fields.manage');
  const fields = useQuery({ ...crmFieldsQuery(catalogCalls), enabled: allowed });
  const draft = useFieldDraft();
  const add = useContactsWrite(catalogWrites.addField, draft.reset);
  const edit = useContactsWrite(catalogWrites.editField, draft.reset);
  const failed = [add, edit].find((m) => m.isError);
  const choices = draft.kind === 'choice' ? [...draft.choices] : [];
  const archive = (f: CrmField) => edit.mutate({ id: f.id, patch: { archived: !f.archived } });
  const save = () => {
    const name = draft.name.trim();
    if (name === '') return;
    if (draft.editing) edit.mutate({ id: draft.editing.id, patch: { name, choices } });
    else add.mutate({ name, kind: draft.kind, choices });
  };
  return {
    allowed,
    back: () => backWithin(contactsHref(base)),
    rows: (fields.data?.items ?? []).map((f) => fieldRow(f, { edit: draft.load, archive })),
    draft,
    save,
    busy: add.isPending || edit.isPending,
    error: failed ? contactErrorText(failed.error) : null,
  };
}
