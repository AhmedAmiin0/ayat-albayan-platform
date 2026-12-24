import { ApiError, invalidateKeys, staffKeys } from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { t } from '@ab/mobile-kit';
import { myPaperWrites } from '@/account/staff/staff-api';
import { useViewerTz } from '@/core/lib/clock';
import { openDownload } from '@/core/lib/http/open-signed';
import type { HeldPapersProps, HeldPapersView } from './HeldPapers.types';
import { paperRow } from './paper-row';

const M = t.hr.phone.papers;

const isGone = (error: unknown): boolean => error instanceof ApiError && error.status === 404;

const problemOf = (error: unknown): string => (isGone(error) ? M.gone : M.openFailed);

/**
 * The address lives 60 seconds and each opening is logged, so a press always asks for a new one
 * and nothing here keeps it: the mutation answers nothing.
 */
export function useHeldPapers({ papers }: HeldPapersProps): HeldPapersView {
  const client = useQueryClient();
  const tz = useViewerTz();
  const opening = useMutation({
    mutationFn: (id: string) => openDownload(myPaperWrites.open.mutationFn(id)),
    onError: (error) => (isGone(error) ? invalidateKeys(client, [staffKeys.me()]) : undefined),
  });
  const press = (id: string) => (opening.isPending ? undefined : opening.mutate(id));
  return {
    rows: papers.map((paper) => paperRow(paper, tz)),
    anyWaiting: papers.some((paper) => paper.state === 'waiting'),
    opening: opening.isPending,
    problem: opening.isError ? problemOf(opening.error) : null,
    open: press,
  };
}
