import { StopAutomations } from '@/features/crm/automations';
import { ContactFields, ContactTags } from '@/features/messaging/contacts/contact';
import type { ContactPanelPartsProps } from './ContactPanelParts.types';
import { useContactPanelParts } from './use-contact-panel-parts';

/** The inbox panel's tags, custom fields and the automations stop (each behind its section). */
export function ContactPanelParts(props: ContactPanelPartsProps) {
  const v = useContactPanelParts(props);
  if (v.contact === undefined) return null;
  return (
    <>
      <ContactTags contact={v.contact} editable={v.editable} />
      <ContactFields contact={v.contact} editable={v.editable} />
      <StopAutomations contactId={v.contact.id} />
    </>
  );
}
