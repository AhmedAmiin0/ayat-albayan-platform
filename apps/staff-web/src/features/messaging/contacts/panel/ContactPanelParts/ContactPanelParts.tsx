import { ContactFields, ContactTags } from '@/features/messaging/contacts/contact';
import type { ContactPanelPartsProps } from './ContactPanelParts.types';
import { useContactPanelParts } from './use-contact-panel-parts';

/** The inbox panel's tags and custom fields (crm_contacts_enabled and contacts.read). */
export function ContactPanelParts(props: ContactPanelPartsProps) {
  const v = useContactPanelParts(props);
  if (v.contact === undefined) return null;
  return (
    <>
      <ContactTags contact={v.contact} editable={v.editable} />
      <ContactFields contact={v.contact} editable={v.editable} />
    </>
  );
}
