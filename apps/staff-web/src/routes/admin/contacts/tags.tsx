import { createFileRoute } from '@tanstack/react-router';
import { TagsPage } from '@/features/messaging/contacts';

/** /admin/contacts/tags: the tags list (tags.manage). */
export const Route = createFileRoute('/admin/contacts/tags')({
  component: TagsPage,
});
