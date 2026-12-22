import { crmContactGone, crmContactQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@ab/web-kit';
import { contactCalls, useContactsOn } from '@/features/messaging/contacts/api';
import type { ContactPageProps } from './ContactPage.types';

/**
 * One contact's read (contacts.read). A 404 (out of reach, merged away) replaces a cached copy;
 * no answer or a server error keeps it and offers a retry, never «not found».
 */
export function useContactPage({ id }: ContactPageProps) {
  const { can } = usePermissions();
  const readable = useContactsOn() && can('contacts.read');
  const detail = useQuery({ ...crmContactQuery(contactCalls, id), enabled: readable });
  return { readable, detail, gone: crmContactGone(detail.error) };
}
