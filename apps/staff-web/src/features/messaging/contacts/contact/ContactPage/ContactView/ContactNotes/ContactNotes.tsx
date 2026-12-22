import { t } from '@ab/web-kit';
import type { ContactNotesProps } from './ContactNotes.types';

/** The chats' internal notes, shown only while the inbox section is on. */
export function ContactNotes({ notes }: ContactNotesProps) {
  return (
    <section aria-label={t.crm.contacts.web.contact.notes} className="grid gap-1.5 text-sm">
      <h3 className="text-xs font-semibold text-ink-2">{t.crm.contacts.web.contact.notes}</h3>
      {notes.length === 0 && (
        <p className="text-xs text-ink-3">{t.crm.contacts.web.contact.noNotes}</p>
      )}
      <ul className="grid gap-1.5">
        {notes.map((note) => (
          <li key={note.id} className="grid gap-0.5 rounded-md bg-act-soft px-2.5 py-2">
            <span className="text-2xs font-semibold text-act">{note.head}</span>
            <span dir="auto" className="whitespace-pre-wrap">
              {note.body}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
