import { mappedRouteForm } from '@ab/client-core';
import { crmContactsWriteRoutes } from '@ab/shared';
import { useId } from 'react';
import { t, useAppForm } from '@ab/web-kit';
import { contactWrites, useCrmWrite } from '@/features/messaging/contacts/api';
import {
  FORM_MESSAGES,
  handleChanges,
  handleValues,
} from '@/features/messaging/contacts/contact/contact-form.helpers';
import type { EditContactDialogProps } from './EditContactDialog.types';

const typedName = (name: string): string | null => (name.trim() === '' ? null : name.trim());

/** A typed name and the handles; an official record's name is shown, never edited here. */
export function useEditContactDialog({ contact, onClose }: EditContactDialogProps) {
  const edit = useCrmWrite(contactWrites.edit);
  const typed = contact.name_source === 'typed';
  const form = useAppForm(
    mappedRouteForm({
      route: crmContactsWriteRoutes.edit,
      defaultValues: { name: contact.name ?? '', ...handleValues(contact.handles) },
      toBody: (v) => ({
        ...(typed ? { name: typedName(v.name) } : {}),
        ...handleChanges(contact.handles, v),
      }),
      send: async (patch) => {
        await edit.mutateAsync({ id: contact.id, patch });
        onClose();
      },
    }),
  );
  const dialog = {
    title: t.crm.contacts.web.form.editTitle,
    Submit: form.FormSubmit,
    Frame: form.FormFrame,
    formId: useId(),
    submitLabel: t.crm.contacts.web.form.save,
    messages: FORM_MESSAGES,
    onClose,
  };
  return { form, dialog, typed };
}
