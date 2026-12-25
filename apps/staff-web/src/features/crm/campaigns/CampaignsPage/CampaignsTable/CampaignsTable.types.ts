import type { BroadcastRow } from '@ab/shared';

export interface CampaignsTableProps {
  rows: readonly BroadcastRow[];
  onOpen: (id: string) => void;
}
