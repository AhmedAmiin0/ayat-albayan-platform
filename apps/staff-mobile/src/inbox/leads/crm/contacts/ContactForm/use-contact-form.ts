import { crmContactQuery } from '@ab/client-core';
import type { CrmContactDetail, CrmHandle } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ltr, t } from '@ab/mobile-kit';
import { backWithin } from '@/core/nav/back-within';
import { useTreeBase } from '@/core/nav/tree-base';
import { contactCalls, contactWrites } from '@/inbox/leads/crm/contacts/contacts-api';
import { contactHref, contactsHref } from '@/inbox/leads/crm/contacts/contact-links';
import { lastWriteError } from '@/inbox/leads/crm/contacts/contact-errors';
import { useContactsAccess } from '@/inbox/leads/crm/contacts/use-contacts-access';
import { useContactsWrite } from '@/inbox/leads/crm/contacts/use-contacts-write';
import { checkCreate, editErrors, editPatch, emptyDraft } from './contact-form';
import type { ContactDraft } from './ContactForm.types';

const F = t.crm.contacts.phone.form;

/** Where the name comes from when an official record names the contact; null for a typed one. */
const sourceNote = (c: CrmContactDetail | null): string | null =>
  c === null || c.name_source === 'typed' ? null : t.crm.contacts.common.nameSource[c.name_source];

/** Create when there is no id; edit once the contact is read. */
const modeOf = (id: string | undefined, c: CrmContactDetail | null) => ({
  ready: id === undefined || c !== null,
  editing: id !== undefined,
  title: id === undefined ? F.newTitle : F.editTitle,
  nameNote: sourceNote(c),
});

const errorsOf = (shown: readonly string[], failed: string | null): string[] => [
  ...shown,
  ...(failed === null ? [] : [failed]),
];

const flip = (now: readonly CrmHandle[], h: CrmHandle): CrmHandle[] =>
  now.includes(h) ? now.filter((x) => x !== h) : [...now, h];

/** The handles held now, each ticked to be removed on save. */
const handleRows = (
  c: CrmContactDetail | null,
  removed: readonly CrmHandle[],
  toggle: (h: CrmHandle) => void,
) =>
  (c?.handles ?? []).map((h) => ({
    key: `${h.channel}:${h.handle}`,
    label: F.removeHandle.replace('{handle}', ltr(`@${h.handle}`)),
    checked: removed.includes(h),
    toggle: () => toggle(h),
  }));

/** Create (no id) or edit one contact; contacts never write an official record. */
export function useContactForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const access = useContactsAccess();
  const base = useTreeBase();
  const ask = crmContactQuery(contactCalls, String(id));
  const c = useQuery({ ...ask, enabled: id !== undefined }).data ?? null;
  const [draft, setDraft] = useState<ContactDraft | null>(null);
  const [removed, setRemoved] = useState<readonly CrmHandle[]>([]);
  const [shown, setShown] = useState<string[]>([]);
  const form = draft ?? emptyDraft(c);
  const create = useContactsWrite(contactWrites.create, (made: CrmContactDetail) =>
    router.replace(contactHref(base, made.id)),
  );
  // An edit returns to the contact page below it; replacing would stack a second copy.
  const back = () => backWithin(c ? contactHref(base, c.id) : contactsHref(base));
  const edit = useContactsWrite(contactWrites.edit, back);
  const submitEdit = (at: CrmContactDetail) => {
    const errors = editErrors(form);
    setShown(errors);
    if (errors.length === 0) edit.mutate({ id: at.id, patch: editPatch(at, form, removed) });
  };
  const submitCreate = () => {
    const check = checkCreate(form);
    setShown(check.errors);
    if (check.errors.length === 0) create.mutate(check.create);
  };
  return {
    allowed: access.can('contacts.edit'),
    ...modeOf(id, c),
    form,
    set: (patch: Partial<ContactDraft>) => setDraft({ ...form, ...patch }),
    handles: handleRows(c, removed, (h) => setRemoved((now) => flip(now, h))),
    errors: errorsOf(shown, lastWriteError([create, edit])),
    busy: create.isPending || edit.isPending,
    submit: () => (c ? submitEdit(c) : submitCreate()),
    back,
  };
}
