import { createFileRoute } from '@tanstack/react-router';
import { ContactPage } from '@/features/messaging/contacts';

/** /sales/contacts/:contactId: one contact as sales may see it. */
export const Route = createFileRoute('/sales/contacts/$contactId')({
  component: SalesContactRoute,
});

function SalesContactRoute() {
  const { contactId } = Route.useParams();
  return <ContactPage base="sales" id={contactId} />;
}
