import { createFileRoute } from '@tanstack/react-router';
import { FieldsPage } from '@/features/messaging/contacts';

/** /admin/contacts/fields: the custom fields list (fields.manage). */
export const Route = createFileRoute('/admin/contacts/fields')({
  component: FieldsPage,
});
