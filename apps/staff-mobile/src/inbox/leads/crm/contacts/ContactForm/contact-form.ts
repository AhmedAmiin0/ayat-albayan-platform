import { normalizePhone, type PhoneResult } from '@ab/core';
import {
  CRM_HANDLE_CHANNELS,
  crmHandleSchema,
  type CrmContactDetail,
  type CrmHandle,
} from '@ab/shared';
import { t } from '@ab/mobile-kit';
import type { ContactDraft, DraftCheck } from './ContactForm.types';

const F = t.crm.contacts.phone.form;

export const emptyDraft = (c: CrmContactDetail | null): ContactDraft => ({
  name: c?.name_source === 'typed' ? (c.name ?? '') : '',
  phone: '',
  instagram: '',
  messenger: '',
});

const handleOf = (d: ContactDraft, channel: CrmHandle['channel']) =>
  crmHandleSchema.safeParse({ channel, handle: d[channel] });

/** The typed handles that parse (no «@», lower case); an empty box adds none. */
export const typedHandles = (d: ContactDraft): CrmHandle[] =>
  CRM_HANDLE_CHANNELS.flatMap((channel) => {
    const parsed = handleOf(d, channel);
    return parsed.success ? [parsed.data] : [];
  });

const badHandle = (d: ContactDraft): boolean =>
  CRM_HANDLE_CHANNELS.some((c) => d[c].trim() !== '' && !handleOf(d, c).success);

/** A typed number checked as E.164 (rule 7); null when the box is empty. */
const phoneOf = (d: ContactDraft): PhoneResult | null =>
  d.phone.trim() === '' ? null : normalizePhone(d.phone);

const phoneErrors = (phone: PhoneResult | null): string[] =>
  phone === null || phone.ok ? [] : [t.common.phoneErrors[phone.reason]];

const e164Of = (phone: PhoneResult | null): string | undefined =>
  phone?.ok ? phone.e164 : undefined;

/** A new contact needs a number or a handle; nothing is sent and no lead is made. */
export function checkCreate(d: ContactDraft): DraftCheck {
  const handles = typedHandles(d);
  const phone = phoneOf(d);
  const none = phone === null && handles.length === 0;
  const errors = [
    ...phoneErrors(phone),
    ...(badHandle(d) ? [F.badHandle] : []),
    ...(none ? [F.needOne] : []),
  ];
  return { errors, create: { name: d.name.trim() || undefined, phone: e164Of(phone), handles } };
}

/** An edit is held back while a typed handle does not parse: nothing is sent. */
export const editErrors = (d: ContactDraft): string[] => (badHandle(d) ? [F.badHandle] : []);

/** An edit: a typed name only while no official record names the contact. */
export const editPatch = (c: CrmContactDetail, d: ContactDraft, removed: readonly CrmHandle[]) => ({
  name: c.name_source === 'typed' ? d.name.trim() || null : undefined,
  add_handles: typedHandles(d),
  remove_handles: [...removed],
});
