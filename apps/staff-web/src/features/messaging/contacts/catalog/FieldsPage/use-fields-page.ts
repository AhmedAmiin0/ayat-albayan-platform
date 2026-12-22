import { crmFieldsQuery } from '@ab/client-core';
import { t } from '@ab/web-kit';
import { catalogCalls, catalogWrites } from '@/features/messaging/contacts/api';
import { useCatalogPage } from '@/features/messaging/contacts/catalog/use-catalog-page';
import { fieldItem } from './fields-page.helpers';

/** The custom fields list (fields.manage): create, rename, add choices, archive. */
export function useFieldsPage() {
  return useCatalogPage({
    key: 'fields.manage',
    query: crmFieldsQuery(catalogCalls),
    edit: catalogWrites.editField,
    words: t.crm.contacts.web.fields,
    item: fieldItem,
  });
}
