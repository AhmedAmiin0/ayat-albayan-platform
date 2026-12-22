import { createFileRoute } from '@tanstack/react-router';
import { ContactsPage, parseContactsSearch } from '@/features/messaging/contacts';

/** /admin/contacts: its filters, saved view and page live in the URL search. */
export const Route = createFileRoute('/admin/contacts/')({
  validateSearch: parseContactsSearch,
  component: AdminContactsRoute,
});

function AdminContactsRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <ContactsPage
      base="admin"
      search={search}
      onSearch={(next) => void navigate({ search: next })}
    />
  );
}
