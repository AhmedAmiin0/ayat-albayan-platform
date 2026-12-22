import { createFileRoute } from '@tanstack/react-router';
import { ImportPage } from '@/features/messaging/contacts';

/** /admin/contacts/import: the CSV import wizard (contacts.import). */
export const Route = createFileRoute('/admin/contacts/import')({
  component: ImportPage,
});
