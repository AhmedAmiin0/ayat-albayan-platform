import { createFileRoute } from '@tanstack/react-router';
import { ContactPage, parseContactSearch } from '@/features/messaging/contacts';

/** /sales/contacts/:contactId: one contact; ?list= keeps the list it was opened from. */
export const Route = createFileRoute('/sales/contacts/$contactId')({
  validateSearch: parseContactSearch,
  component: SalesContactRoute,
});

function SalesContactRoute() {
  const { contactId } = Route.useParams();
  const { list } = Route.useSearch();
  return <ContactPage base="sales" id={contactId} list={list ?? {}} />;
}
