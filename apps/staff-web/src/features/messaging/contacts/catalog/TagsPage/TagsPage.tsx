import { CatalogFrame } from '@/features/messaging/contacts/catalog/CatalogFrame';
import { ContactsOff } from '@/features/messaging/contacts/ContactsOff';
import { TagDialog } from './TagDialog';
import { useTagsPage } from './use-tags-page';

/** Archiving hides a tag and keeps it on its contacts; nothing here deletes. */
export function TagsPage() {
  const v = useTagsPage();
  if (!v.shown) return <ContactsOff />;
  return (
    <CatalogFrame
      {...v.frame}
      dialog={v.editing && <TagDialog tag={v.editing.item} onClose={v.close} />}
    />
  );
}
