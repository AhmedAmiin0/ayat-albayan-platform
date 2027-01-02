import { reportPublicIdSchema } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, usePathname } from 'expo-router';
import { z } from 'zod';
import { useFamilyClock } from '@/portal';
import { whoWhen } from '@/report';
import { reportLinkQuery } from '@/links/api';
import { linkUrlOf, NO_ID } from '@/links/link-path';
import { goHome } from '@/links/open-linked';
import type { ReportLinkScreenView } from './ReportLinkScreen.types';
import { isGoneLink } from './report-link.helpers';

/** link/report/[id]: the public id, checked before it is read; a link with none is invalid. */
const paramsSchema = z.object({ id: z.string().min(1).catch(NO_ID) });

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
    goHome,
  };
}
