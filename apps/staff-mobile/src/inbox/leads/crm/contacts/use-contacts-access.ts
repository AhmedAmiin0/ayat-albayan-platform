import type { Permission } from '@ab/catalog';
import { crmSectionOn } from '@ab/settings';
import { usePublicConfig } from '@ab/mobile-kit';
import { useCrmViewer } from '@/inbox/leads/crm/use-crm-viewer';
import type { ContactsAccess } from './contacts.types';

/**
 * crm_contacts_enabled and the viewer's keys. A teacher is refused whatever the keys say (docs/77
 * contacts plan «Who sees whom»); off grants nothing, so no contacts read is ever sent.
 */
export function useContactsAccess(): ContactsAccess {
  const on = crmSectionOn(usePublicConfig(), 'contacts');
  const viewer = useCrmViewer();
  const staff = on && viewer.role !== null && viewer.role !== 'teacher';
  const can = (key: Permission): boolean => staff && viewer.can(key);
  return { on, read: can('contacts.read'), can, me: viewer.id };
}
