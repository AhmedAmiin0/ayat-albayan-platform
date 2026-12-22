import { mappedRouteForm } from '@ab/client-core';
import { crmContactsWriteRoutes } from '@ab/shared';
import { useNavigate } from '@tanstack/react-router';
import { useId } from 'react';
import { t, useAppForm, usePhoneEntry } from '@ab/web-kit';
import { contactLink, contactWrites, useCrmWrite } from '@/features/messaging/contacts/api';
import {
  FORM_MESSAGES,
  handlesOf,
} from '@/features/messaging/contacts/contact/contact-form.helpers';
import type { CreateContactDialogProps } from './CreateContactDialog.types';

const START = { name: '', instagram: '', messenger: '' };

/** A number in the picked country, a handle or both; nothing is sent and no lead is made. */
export function useCreateContactDialog({ base, onClose }: CreateContactDialogProps) {
  const entry = usePhoneEntry();
  const navigate = useNavigate();
  const create = useCrmWrite(contactWrites.create);
  const badPhone = entry.check.state === 'bad' || entry.check.state === 'typing';
  const form = useAppForm(
    mappedRouteForm({
      route: crmContactsWriteRoutes.create,
      defaultValues: START,
      check: () => (badPhone ? [{ path: '', message: 'invalid_length' }] : []),
      toBody: (v) => ({
        name: v.name.trim() === '' ? undefined : v.name.trim(),
        phone: entry.check.e164 ?? undefined,
        handles: handlesOf(v),
      }),
      send: async (body) => {
        const made = await create.mutateAsync(body);
        onClose();
        await navigate(contactLink(base, made.id));
      },
    }),
  );
  const dialog = {
    title: t.crm.contacts.web.form.createTitle,
    description: t.crm.contacts.web.form.nothingSent,
    Submit: form.FormSubmit,
    Frame: form.FormFrame,
    formId: useId(),
    submitLabel: t.crm.contacts.web.form.create,
    messages: FORM_MESSAGES,
    onClose,
  };
  return { form, dialog, entry };
}
