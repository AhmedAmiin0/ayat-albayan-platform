import type { PriceListVersion } from '@ab/shared';

export interface VersionListProps {
  /** Newest first: the first is the current version. */
  versions: readonly PriceListVersion[];
  /** The version whose prices show under its row. */
  openId: string | null;
  onToggle: (id: string) => void;
}
