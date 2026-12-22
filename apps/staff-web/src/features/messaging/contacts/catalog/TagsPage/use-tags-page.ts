import { crmTagsQuery } from '@ab/client-core';
import { t } from '@ab/web-kit';
import { catalogCalls, catalogWrites } from '@/features/messaging/contacts/api';
import { useCatalogPage } from '@/features/messaging/contacts/catalog/use-catalog-page';
import { tagItem } from './tags-page.helpers';

/** The tags list (tags.manage): create, rename, recolour, archive and unarchive. */
export function useTagsPage() {
  return useCatalogPage({
    key: 'tags.manage',
    query: crmTagsQuery(catalogCalls),
    edit: catalogWrites.editTag,
    words: t.crm.contacts.web.tags,
    item: tagItem,
  });
}
