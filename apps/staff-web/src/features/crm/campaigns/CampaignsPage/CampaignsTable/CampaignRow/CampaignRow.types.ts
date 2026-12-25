import type { BroadcastRow } from '@ab/shared';

export interface CampaignRowProps {
  row: BroadcastRow;
  onOpen: (id: string) => void;
}
