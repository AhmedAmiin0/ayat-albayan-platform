import type { RowMenuItem } from '@ab/web-kit';
import type { CSSProperties } from 'react';

export interface CatalogItemProps {
  name: string;
  /** A tag's tone; a field has none. */
  tone?: CSSProperties;
  details: readonly string[];
  archived: boolean;
  menuLabel: string;
  menu: readonly RowMenuItem[];
}
