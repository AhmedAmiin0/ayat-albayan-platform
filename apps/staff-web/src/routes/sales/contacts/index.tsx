import { createFileRoute } from '@tanstack/react-router';
import { ContactsPage, parseContactsSearch } from '@/features/messaging/contacts';

/** /sales/contacts: its filters, saved view and page live in the URL search. */
export const Route = createFileRoute('/sales/contacts/')({
  validateSearch: parseContactsSearch,
  component: SalesContactsRoute,
});

function SalesContactsRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <ContactsPage
      base="sales"
      search={search}
      onSearch={(next) => void navigate({ search: next })}
    />
  );
}
