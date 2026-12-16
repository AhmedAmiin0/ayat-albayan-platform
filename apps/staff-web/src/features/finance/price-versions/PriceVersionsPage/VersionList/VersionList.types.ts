import type { PriceListVersion } from '@ab/shared';

export interface VersionListProps {
  /** Newest first: the first one is the current version. */
  versions: readonly PriceListVersion[];
  shownId: string;
  onPick: (id: string) => void;
}
