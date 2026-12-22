import { createFileRoute } from '@tanstack/react-router';
import { ContactsPage } from '@/features/messaging/contacts';

/** /admin/contacts (docs/77 §8); not found while crm_contacts_enabled is off. */
export const Route = createFileRoute('/admin/contacts/')({
  component: AdminContactsRoute,
});

function AdminContactsRoute() {
  return <ContactsPage base="admin" />;
}
