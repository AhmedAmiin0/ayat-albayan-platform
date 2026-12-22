import { createFileRoute } from '@tanstack/react-router';
import { ContactPage } from '@/features/messaging/contacts';

/** /admin/contacts/:contactId: one contact, its channels, tags, fields and linked records. */
export const Route = createFileRoute('/admin/contacts/$contactId')({
  component: AdminContactRoute,
});

function AdminContactRoute() {
  const { contactId } = Route.useParams();
  return <ContactPage base="admin" id={contactId} />;
}
