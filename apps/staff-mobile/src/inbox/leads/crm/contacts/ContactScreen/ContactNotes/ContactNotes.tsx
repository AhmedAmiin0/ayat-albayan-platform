import { View } from 'react-native';
import { AppText, Note, Section, space, t, type, useTheme } from '@ab/mobile-kit';
import type { ContactNotesProps } from './ContactNotes.types';
import { useContactNotes } from './use-contact-notes';

/** The chats' notes in full, only when the API returns them (the inbox switch is on). */
export function ContactNotes({ notes }: ContactNotesProps) {
  const { color } = useTheme();
  const lines = useContactNotes(notes ?? []);
  if (notes === null) return null;
  return (
    <Section title={t.crm.contacts.phone.contact.notes} testID="contact-notes">
      <View style={{ gap: space[3] }}>
        {lines.length === 0 ? <Note>{t.crm.contacts.phone.contact.noNotes}</Note> : null}
        {lines.map((n) => (
          <View key={n.id} style={{ gap: space[1] }}>
            <AppText style={{ fontSize: type.size.xs, color: color.ink3 }}>{n.by}</AppText>
            <AppText style={{ fontSize: type.size.sm, color: color.ink }}>{n.body}</AppText>
          </View>
        ))}
      </View>
    </Section>
  );
}
