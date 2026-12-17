import { reportCalls } from '@ab/client-core';
import { call, pathKey } from '@ab/mobile-kit';
import { queryOptions } from '@tanstack/react-query';

const reports = reportCalls(call);

/** Under ['reports'], so a submit's invalidation reaches the form, the pending list and history. */
export const reportFormKey = (lessonId: string) => [...pathKey('/reports'), 'form', lessonId];

/**
 * R1: GET /lessons/:id/report-form — creates the drafts on first open. Persisted for offline; no
 * retries, so an offline open falls back to the saved form at once (as the web). The report
 * screen and the room's mushaf save (its students) read it.
 */
export const reportFormQuery = (lessonId: string) =>
  queryOptions({
    queryKey: reportFormKey(lessonId),
    queryFn: () => reports.form({ id: lessonId }),
    retry: false,
  });
