import { createFileRoute } from '@tanstack/react-router';
import { ImportPage, parseImportSearch } from '@/features/messaging/contacts';

/** /admin/contacts/import: the CSV import wizard (contacts.import); ?id= is its import. */
export const Route = createFileRoute('/admin/contacts/import')({
  validateSearch: parseImportSearch,
  component: AdminImportRoute,
});

function AdminImportRoute() {
  const { id } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <ImportPage
      importId={id ?? null}
      onImportId={(next) => void navigate({ search: { id: next } })}
    />
  );
}
