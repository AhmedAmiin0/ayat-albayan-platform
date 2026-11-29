import { sendCounts } from '@ab/client-core';
import type { ShortLinkDetail } from '@ab/shared';
import { t, type TabOption } from '@ab/web-kit';
import type { LinkDetailTab } from '@/features/platform/short-links/shared/link-routes';

const words = t.shortLinks.detail.tabs;

export const LINK_TABS_ID = 'link-lists';

/** The recipients tab carries the failed sends as its badge; none when nothing failed. */
export function linkTabs(link: ShortLinkDetail): TabOption<LinkDetailTab>[] {
  const failed = sendCounts(link.userList).failed;
  const recipients = { value: 'recipients' as const, label: words.recipients };
  return [
    failed > 0 ? { ...recipients, badge: failed } : recipients,
    { value: 'visitors', label: words.visitors },
  ];
}
