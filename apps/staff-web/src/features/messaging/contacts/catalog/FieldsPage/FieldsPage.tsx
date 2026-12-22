import { CatalogFrame } from '@/features/messaging/contacts/catalog/CatalogFrame';
import { ContactsOff } from '@/features/messaging/contacts/ContactsOff';
import { FieldDialog } from './FieldDialog';
import { useFieldsPage } from './use-fields-page';

/** Archiving hides a field and keeps its values; nothing here deletes. */
export function FieldsPage() {
  const v = useFieldsPage();
  if (!v.shown) return <ContactsOff />;
  return (
    <CatalogFrame
      {...v.frame}
      dialog={v.editing && <FieldDialog field={v.editing.item} onClose={v.close} />}
    />
  );
}
