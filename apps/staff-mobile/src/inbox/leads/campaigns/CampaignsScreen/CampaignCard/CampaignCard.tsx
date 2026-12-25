import { ListRow, StatusChip } from '@ab/mobile-kit';
import { stateChip } from '@/inbox/leads/campaigns/campaign-words';
import type { CampaignCardProps } from './CampaignCard.types';
import { cardSubtitle } from './campaign-card.helpers';

/** One campaign: its name, its state and how many it reaches; the whole row opens it. */
export function CampaignCard({ row, onOpen }: CampaignCardProps) {
  return (
    <ListRow
      title={row.name}
      subtitle={cardSubtitle(row)}
      trailing={<StatusChip {...stateChip(row)} size="sm" />}
      onPress={() => onOpen(row.id)}
    />
  );
}
