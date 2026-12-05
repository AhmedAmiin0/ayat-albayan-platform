import { RATING_TEMPLATE, templateCatalogRoutes } from '@ab/shared';
import { adminTemplateCalls } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { pathKey, call } from '@ab/mobile-kit';

const templates = adminTemplateCalls(call);

/** Only Meta-approved templates; lesson_rating is left out since only the web picks its lesson. */
export function useApprovedTemplates(enabled: boolean) {
  return useQuery({
    queryKey: pathKey(templateCatalogRoutes.list.path),
    queryFn: templates.list,
    select: (rows) =>
      rows.filter((row) => row.status === 'approved' && row.key !== RATING_TEMPLATE),
    enabled,
  });
}
