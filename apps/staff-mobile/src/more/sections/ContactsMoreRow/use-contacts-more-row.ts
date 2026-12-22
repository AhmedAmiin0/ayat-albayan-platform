import { crmSectionOn } from '@ab/settings';
import { router } from 'expo-router';
import { usePublicConfig } from '@ab/mobile-kit';
import type { ContactsMoreRowProps } from './ContactsMoreRow.types';

/** Shown only with crm_contacts_enabled on and contacts.read held (and never to a teacher). */
export function useContactsMoreRow({ can, href }: ContactsMoreRowProps) {
  const on = crmSectionOn(usePublicConfig(), 'contacts');
  return {
    shown: on && can('contacts.read'),
    open: () => router.push(href),
  };
}
