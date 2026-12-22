import { QueryState, t } from '@ab/web-kit';
import { ContactsOff } from '@/features/messaging/contacts/ContactsOff';
import type { ContactPageProps } from './ContactPage.types';
import { ContactView } from './ContactView';
import { useContactPage } from './use-contact-page';

/** One contact's page; not found while the section is off or the contact is out of reach. */
export function ContactPage(props: ContactPageProps) {
  const v = useContactPage(props);
  if (!v.readable || v.gone) return <ContactsOff />;
  return (
    <QueryState query={v.detail} rows={6} errorText={t.common.loadFailed}>
      {(contact) => <ContactView base={props.base} contact={contact} list={props.list ?? {}} />}
    </QueryState>
  );
}
