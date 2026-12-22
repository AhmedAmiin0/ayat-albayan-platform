import { crmFieldsQuery } from '@ab/client-core';
import type { CrmField } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { t } from '@ab/mobile-kit';
import { catalogCalls, catalogWrites } from '@/inbox/leads/crm/contacts/contacts-api';
import { lastWriteError } from '@/inbox/leads/crm/contacts/contact-errors';
import { catalogList } from '@/inbox/leads/crm/contacts/parts/CatalogList';
import { useCatalogScreen } from '@/inbox/leads/crm/contacts/use-catalog-screen';
import { useContactsWrite } from '@/inbox/leads/crm/contacts/use-contacts-write';
import { fieldRow } from './field-rows';
import { useFieldDraft } from './use-field-draft';

const WORDS = {
  empty: t.crm.contacts.phone.fields.none,
  failed: t.crm.contacts.phone.fieldsScreen.loadFailed,
};

/**
 * Create, rename, add choices and archive fields (fields.manage); a field's kind never changes.
 * An edit opens in a sheet; archiving is its own write, so it never wipes a form being typed.
 */
export function useFieldsScreen() {
  const { access, back } = useCatalogScreen();
  const allowed = access.can('fields.manage');
  const fields = useQuery({ ...crmFieldsQuery(catalogCalls), enabled: allowed });
  const fresh = useFieldDraft();
  const change = useFieldDraft();
  const add = useContactsWrite(catalogWrites.addField, fresh.reset);
  const edit = useContactsWrite(catalogWrites.editField, change.reset);
  const archive = useContactsWrite(catalogWrites.editField);
  const open = (f: CrmField) => {
    edit.reset();
    change.load(f);
  };
  const flip = (f: CrmField) => archive.mutate({ id: f.id, patch: { archived: !f.archived } });
  const saveNew = () => {
    const name = fresh.name.trim();
    if (name === '') return;
    add.mutate({ name, kind: fresh.kind, choices: fresh.listed() });
  };
  const saveEdit = () => {
    const name = change.name.trim();
    if (change.editing === null || name === '') return;
    edit.mutate({ id: change.editing.id, patch: { name, ...change.sent() } });
  };
  return {
    allowed,
    back,
    list: catalogList({
      read: fields,
      rows: (fields.data?.items ?? []).map((f) => fieldRow(f, { edit: open, archive: flip })),
      words: WORDS,
      archive,
    }),
    create: { draft: fresh, onSave: saveNew, busy: add.isPending, error: lastWriteError([add]) },
    sheet: {
      open: change.editing !== null,
      onClose: change.reset,
      form: {
        draft: change,
        onSave: saveEdit,
        busy: edit.isPending,
        error: lastWriteError([edit]),
      },
    },
  };
}
