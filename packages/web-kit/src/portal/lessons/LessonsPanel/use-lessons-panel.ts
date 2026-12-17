import { nextLesson, PORTAL_REFRESH_MS } from '@ab/client-core';
import type { PortalLessons } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useNow } from '@ab/web-kit/lib/time/use-now';
import { portalLessonsQuery } from '@ab/web-kit/portal/api';
import type { Props } from './LessonsPanel.types';

export function useLessonsPanel({ student, exceptNext = false }: Props) {
  const query = useQuery(portalLessonsQuery(student.id));
  const now = useNow(PORTAL_REFRESH_MS);
  const skipOf = (read: PortalLessons) => (exceptNext ? nextLesson(read.lessons, now) : null);
  return { query, skipOf };
}
