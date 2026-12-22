import { Link } from '@tanstack/react-router';
import { Button, Cartouche, PageHead, t } from '@ab/web-kit';
import { ContactFields } from '@/features/messaging/contacts/contact/ContactFields';
import { ContactChannels } from './ContactChannels';
import { ContactFacts } from './ContactFacts';
import { ContactNotes } from './ContactNotes';
import { LinkedRecords } from './LinkedRecords';
import { ContactTags } from '@/features/messaging/contacts/contact/ContactTags';
import { EditContactDialog } from '@/features/messaging/contacts/contact/EditContactDialog';
import { RecordLink } from '@/features/messaging/contacts/contact/RecordLink';
import type { ContactViewProps } from './ContactView.types';
import { useContactView } from './use-contact-view';

/** Contacts never write to official records, so the page says where the name comes from. */
export function ContactView(props: ContactViewProps) {
  const v = useContactView(props);
  return (
    <>
      <PageHead>
        <div className="grid gap-1">
          <Link
            {...v.back}
            className="inline-flex min-h-11 items-center text-xs text-ink-2 hover:text-lapis sm:min-h-8"
          >
            {t.crm.contacts.web.contact.back}
          </Link>
          <Cartouche>{v.view.name}</Cartouche>
          <ContactFacts facts={v.view.facts} />
          <p className="flex flex-wrap gap-2 text-xs text-ink-2">
            {v.view.sourceText}
            {v.view.source && (
              <RecordLink
                record={v.view.source.ref}
                label={v.view.source.label}
                linked={v.view.linked}
              />
            )}
          </p>
        </div>
        <div className="ms-auto flex flex-wrap gap-2">
          {v.chat && (
            <Button asChild variant="secondary">
              <Link {...v.chat}>{t.crm.contacts.web.contact.openChat}</Link>
            </Button>
          )}
          {v.editable && <Button onClick={v.openEdit}>{t.crm.contacts.web.contact.edit}</Button>}
        </div>
      </PageHead>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="grid content-start gap-5">
          <ContactChannels channels={v.view.channels} />
          <ContactTags contact={props.contact} editable={v.editable} />
          <ContactFields contact={props.contact} editable={v.editable} />
        </div>
        <div className="grid content-start gap-5">
          <LinkedRecords records={v.view.records} linked={v.view.linked} />
          {v.view.notes && <ContactNotes notes={v.view.notes} />}
        </div>
      </div>
      {v.editing && <EditContactDialog contact={props.contact} onClose={v.closeEdit} />}
    </>
  );
}
