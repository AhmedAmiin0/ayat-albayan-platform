import type { ShortLinkDetail } from '@ab/shared';
import type { LinkDetailTab } from '@/features/platform/short-links/shared/link-routes';

export interface LinkListsProps {
  link: ShortLinkDetail;
  tab: LinkDetailTab;
  onTab: (tab: LinkDetailTab) => void;
}
