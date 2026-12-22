import { apiErrorCode } from '@ab/client-core';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { contactWrites, useCrmWrite } from '@/features/messaging/contacts/api';
import type { FieldRowProps } from './FieldRow.types';

const C = t.crm.contacts.web.contact;
const BOOL_WORDS = new Map([
  ['true', t.common.yes],
  ['false', t.common.no],
]);

/** A value that does not fit the field's kind says so; any other refusal is the common error. */
const errorText = (error: unknown): string =>
  apiErrorCode(error) === 'invalid_field_value' ? C.invalidValue : t.common.error;

/** A draft of one value, saved with PUT …/fields/:fieldId; '' clears it. */
export function useFieldRow({ contactId, field, value }: FieldRowProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const save = useCrmWrite(contactWrites.value);
  const typed = draft ?? value;
  return {
    label: C.fieldsLabel.replace('{name}', field.name),
    shown: BOOL_WORDS.get(value) ?? (value === '' ? '—' : value),
    typed,
    setDraft,
    changed: draft !== null && draft !== value,
    save: () =>
      save.mutate(
        { id: contactId, fieldId: field.id, value: typed === '' ? null : typed },
        { onSuccess: () => setDraft(null) },
      ),
    busy: save.isPending,
    error: save.isError ? errorText(save.error) : null,
  };
}
