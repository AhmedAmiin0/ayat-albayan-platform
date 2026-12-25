import { View } from 'react-native';
import { space } from '@ab/mobile-kit';
import { StopAutomationsRow } from '@/inbox/leads/automations';
import { ContactFields } from '@/inbox/leads/crm/contacts/parts/ContactFields';
import { ContactTags } from '@/inbox/leads/crm/contacts/parts/ContactTags';
import type { ContactPanelProps } from './ContactPanel.types';
import { useContactPanel } from './use-contact-panel';

/** The inbox contact sheet's tags and fields; nothing at all while contacts are off. */
export function ContactPanel(props: ContactPanelProps) {
  const panel = useContactPanel(props);
  if (!panel.contact) return null;
  return (
    <View testID="crm-contact-crm" style={{ gap: space[4] }}>
      <ContactTags
        contactId={panel.contact.id}
        tagIds={panel.contact.tag_ids}
        editable={panel.editable}
        canCreate={panel.canCreate}
      />
      <ContactFields
        contactId={panel.contact.id}
        values={panel.contact.values}
        editable={panel.editable}
        serverNow={panel.contact.server_now}
      />
      <StopAutomationsRow contactId={panel.contact.id} />
    </View>
  );
}
