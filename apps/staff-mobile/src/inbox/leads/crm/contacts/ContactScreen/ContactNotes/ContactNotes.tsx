import { InsetGroup, ListRow, Section, t } from '@ab/mobile-kit';
import type { ContactNotesProps } from './ContactNotes.types';

/** The chats' notes, only when the API returns them (the inbox switch is on). */
export function ContactNotes({ notes }: ContactNotesProps) {
  if (notes === null) return null;
  return (
    <Section title={t.crm.contacts.phone.contact.notes} testID="contact-notes">
      <InsetGroup>
        {notes.map((n) => (
          <ListRow key={n.id} title={n.author.name} subtitle={n.body} />
        ))}
      </InsetGroup>
    </Section>
  );
}
