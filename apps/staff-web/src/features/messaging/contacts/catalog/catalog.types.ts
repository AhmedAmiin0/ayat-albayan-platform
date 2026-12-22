import type { Permission } from '@ab/catalog';
import type { CrmContactsMutation, CrmContactsQueryOptions, CrmPatchAsk } from '@ab/client-core';
import type { CatalogItemProps } from '@/features/messaging/contacts/catalog/CatalogItem';

/** What a tag or field row's menu does. */
export interface CatalogActions<T> {
  edit: (item: T) => void;
  archive: (item: T) => void;
}

/** A tag or a field: archiving hides it and keeps it. */
export interface Archivable {
  id: string;
  archived: boolean;
}

/** The page's words, as ar.json holds them for tags and for fields. */
export interface CatalogWords {
  title: string;
  subtitle: string;
  add: string;
  archiveHint: string;
  empty: string;
}

export interface CatalogAsk<T extends Archivable> {
  /** tags.manage or fields.manage. */
  key: Permission;
  query: CrmContactsQueryOptions<{ items: T[] }>;
  edit: CrmContactsMutation<CrmPatchAsk<{ archived?: boolean }>, unknown>;
  words: CatalogWords;
  item: (row: T, on: CatalogActions<T>) => CatalogItemProps;
}
