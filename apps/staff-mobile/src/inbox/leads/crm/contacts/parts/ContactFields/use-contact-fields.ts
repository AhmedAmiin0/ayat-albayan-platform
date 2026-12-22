import { crmFieldsQuery } from '@ab/client-core';
import type { CrmField, CrmFieldKind } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ltr, t } from '@ab/mobile-kit';
import { catalogCalls, contactWrites } from '@/inbox/leads/crm/contacts/contacts-api';
import { lastWriteError } from '@/inbox/leads/crm/contacts/contact-errors';
import { useContactsWrite } from '@/inbox/leads/crm/contacts/use-contacts-write';
import type { ActionRow } from '@/inbox/leads/crm/contacts/parts/ActionRows/ActionRows.types';
import type { ContactFieldsProps } from './ContactFields.types';
import type { FieldEditorProps } from './FieldEditor/FieldEditor.types';

const YES_NO = new Map([
  ['true', t.common.yes],
  ['false', t.common.no],
]);

const asIs = (value: string): string => value;

/** What a value reads as: yes/no in words, a number or a day as an LTR island. */
const SHOW: Readonly<Record<CrmFieldKind, (value: string) => string>> = {
  text: asIs,
  choice: asIs,
  boolean: (value) => YES_NO.get(value) ?? value,
  number: ltr,
  date: ltr,
};

const shownValue = (field: CrmField, value: string | undefined): string =>
  value === undefined ? t.common.unset : SHOW[field.kind](value);

interface RowAsk {
  field: CrmField;
  value: string | undefined;
  /** Null without contacts.edit: no edit button. */
  edit: ((field: CrmField) => void) | null;
}

const fieldRow = ({ field, value, edit }: RowAsk): ActionRow => ({
  key: field.id,
  title: field.name,
  detail: shownValue(field, value),
  actions: edit
    ? [
        {
          key: 'edit',
          label: t.common.edit,
          spoken: t.crm.contacts.phone.fields.editOne.replace('{name}', field.name),
          variant: 'ghost',
          onPress: () => edit(field),
        },
      ]
    : [],
});

const blankToNull = (text: string): string | null => (text.trim() === '' ? null : text.trim());

/** The live fields with the contact's values; one edited at a time, saved or cleared. */
export function useContactFields(p: ContactFieldsProps) {
  const fields = useQuery(crmFieldsQuery(catalogCalls)).data?.items ?? [];
  const [editing, setEditing] = useState<CrmField | null>(null);
  const [draft, setDraft] = useState('');
  const save = useContactsWrite(contactWrites.value, () => setEditing(null));
  const valueOf = (id: string) => p.values.find((v) => v.field_id === id)?.value;
  const edit = (field: CrmField) => {
    save.reset();
    setDraft(valueOf(field.id) ?? '');
    setEditing(field);
  };
  const editor: FieldEditorProps | null =
    editing === null
      ? null
      : {
          field: editing,
          value: draft,
          onChange: setDraft,
          onSave: () =>
            save.mutate({ id: p.contactId, fieldId: editing.id, value: blankToNull(draft) }),
          onClear: () => save.mutate({ id: p.contactId, fieldId: editing.id, value: null }),
          onCancel: () => setEditing(null),
          busy: save.isPending,
          serverNow: p.serverNow,
        };
  return {
    rows: fields
      .filter((f) => !f.archived)
      .map((field) =>
        fieldRow({ field, value: valueOf(field.id), edit: p.editable ? edit : null }),
      ),
    editor,
    error: lastWriteError([save]),
  };
}
