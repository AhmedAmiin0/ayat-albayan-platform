import type { AudienceTab } from '@ab/shared';
import type { useCatalogue } from '@/features/messaging/notification-catalogue';

export interface BodyProps {
  list: ReturnType<typeof useCatalogue>;
  tab: AudienceTab;
  onTab: (tab: AudienceTab) => void;
}
