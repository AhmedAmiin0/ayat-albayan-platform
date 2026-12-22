import type { QueryRead } from '@ab/client-core';
import type { ReactNode } from 'react';
import type { CatalogItemProps } from '@/features/messaging/contacts/catalog/CatalogItem';

export interface CatalogFrameProps {
  title: string;
  subtitle: string;
  addLabel: string;
  onAdd: () => void;
  query: QueryRead<unknown>;
  /** Archiving hides an item; this line says so above the list. */
  hint: string;
  empty: string;
  rows: readonly { id: string; item: CatalogItemProps }[];
  /** Why the last archive or restore failed; null otherwise. */
  error: string | null;
  /** The open create or edit dialog, if any. */
  dialog: ReactNode;
}
