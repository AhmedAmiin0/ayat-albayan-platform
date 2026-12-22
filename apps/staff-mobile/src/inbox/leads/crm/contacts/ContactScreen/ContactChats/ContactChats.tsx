import { View } from 'react-native';
import { Note, Section, space, t } from '@ab/mobile-kit';
import { ActionRows } from '@/inbox/leads/crm/contacts/parts/ActionRows';
import type { ContactChatsProps } from './ContactChats.types';

/** The channels: each chat with its owner and a way into today's chat, then the handles. */
export function ContactChats({ chats, handles }: ContactChatsProps) {
  const none = chats.length === 0 && handles.length === 0;
  return (
    <Section title={t.crm.contacts.phone.contact.channels}>
      <View testID="contact-channels" style={{ gap: space[2] }}>
        {none ? <Note>{t.crm.contacts.phone.contact.noChannels}</Note> : null}
        <ActionRows rows={[...chats, ...handles]} />
      </View>
    </Section>
  );
}
