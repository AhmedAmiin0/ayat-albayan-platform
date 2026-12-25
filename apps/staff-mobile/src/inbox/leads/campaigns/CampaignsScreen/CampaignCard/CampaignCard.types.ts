import type { BroadcastRow } from '@ab/shared';

export interface CampaignCardProps {
  row: BroadcastRow;
  onOpen: (id: string) => void;
}
