import { createFileRoute } from '@tanstack/react-router';
import { ContactPage, parseContactSearch } from '@/features/messaging/contacts';

/** /admin/contacts/:contactId: one contact; ?list= keeps the list it was opened from. */
export const Route = createFileRoute('/admin/contacts/$contactId')({
  validateSearch: parseContactSearch,
  component: AdminContactRoute,
});

function AdminContactRoute() {
  const { contactId } = Route.useParams();
  const { list } = Route.useSearch();
  return <ContactPage base="admin" id={contactId} list={list ?? {}} />;
}
