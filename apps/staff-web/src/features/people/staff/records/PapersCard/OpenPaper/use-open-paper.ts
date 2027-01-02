import { useMutation } from '@tanstack/react-query';
import { openAfter, t } from '@ab/web-kit';
import { paperWritesOf } from '@/features/people/staff/api';
import { paperName } from '@/features/people/staff/records/PapersCard/paper-text';
import type { OpenPaperProps } from './OpenPaper.types';

const P = t.hr.file.papers;

/**
 * The server writes down who opens a paper and signs an address for a minute, so it is asked for
 * at each press and goes straight to the new tab: no cache, state or page ever holds it.
 */
export function useOpenPaper({ personId, paper }: OpenPaperProps) {
  const { open } = paperWritesOf(personId);
  const opening = useMutation({
    mutationFn: () => openAfter(async () => (await open.mutationFn(paper.id)).url),
  });
  return {
    label: P.openOf.replace('{name}', paperName(paper)),
    press: () => opening.mutate(),
    isPending: opening.isPending,
    problem: opening.isError ? P.openFailed : null,
  };
}
