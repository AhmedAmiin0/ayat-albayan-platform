import { crmFieldsQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { catalogCalls } from '@/features/messaging/contacts/api';
import type { ContactFieldsProps } from './ContactFields.types';

/** The live fields in their order, each with the contact's value ('' for none). */
export function useContactFields({ contact }: ContactFieldsProps) {
  const fields = useQuery(crmFieldsQuery(catalogCalls)).data?.items ?? [];
  const valueOf = (fieldId: string) =>
    contact.values.find((v) => v.field_id === fieldId)?.value ?? '';
  return {
    rows: fields.filter((f) => !f.archived).map((field) => ({ field, value: valueOf(field.id) })),
  };
}
