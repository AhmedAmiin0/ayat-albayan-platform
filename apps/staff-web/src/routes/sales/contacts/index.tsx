import { createFileRoute } from '@tanstack/react-router';
import { ContactsPage } from '@/features/messaging/contacts';

/** /sales/contacts: the people sales may see (contacts.read). */
export const Route = createFileRoute('/sales/contacts/')({
  component: SalesContactsRoute,
});

function SalesContactsRoute() {
  return <ContactsPage base="sales" />;
}
