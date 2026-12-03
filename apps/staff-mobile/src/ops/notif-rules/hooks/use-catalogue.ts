import { routePath } from '@ab/core';
import { notificationRuleRoutes, type NotificationsOverview } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { call } from '@ab/mobile-kit';
import { useSettings } from '@/ops/settings/use-settings';
import { notifRuleKeys } from '@/core/lib/keys';

/** The key carries the settings' fetch time, so a saved field refetches the list. */
export function useCatalogue() {
  const version = useSettings().dataUpdatedAt;
  return useQuery({
    queryKey: notifRuleKeys.catalogue(version),
    queryFn: () =>
      call<NotificationsOverview>({ path: routePath(notificationRuleRoutes.overview) }),
    placeholderData: (previous) => previous,
  });
}
