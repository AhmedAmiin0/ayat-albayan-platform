import { reportPublicIdSchema } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams, usePathname } from 'expo-router';
import { z } from 'zod';
import { useFamilyClock } from '@/portal';
import { whoWhen } from '@/report';
import { reportLinkQuery } from '@/links/api';
import { linkUrlOf } from '@/links/link-path';
import type { ReportLinkScreenView } from './ReportLinkScreen.types';
import { isGoneLink } from './report-link.helpers';

/** link/report/[id]: the link's public id, checked before it is read (rule 12). */
const paramsSchema = z.object({ id: z.string() });

export function useReportLinkScreen(): ReportLinkScreenView {
  const { id } = paramsSchema.parse(useLocalSearchParams());
  const known = reportPublicIdSchema.safeParse(id).success;
  const page = useQuery({ ...reportLinkQuery(id), enabled: known });
  const clock = useFamilyClock();
  return {
    page,
    invalid: !known || isGoneLink(page.error),
    subtitle: page.data && whoWhen(page.data, clock),
    linkUrl: linkUrlOf(usePathname(), id),
    goHome: () => router.replace('/'),
  };
}
