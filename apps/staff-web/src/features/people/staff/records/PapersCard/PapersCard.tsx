import { QueryState, t } from '@ab/web-kit';
import { useStaffPapers } from '@/features/people/staff/api';
import type { PapersCardProps } from './PapersCard.types';
import { PapersList } from './PapersList';

/** One person's papers (docs/81 §6); only whoever holds staff.papers gets this far. */
export function PapersCard({ person }: PapersCardProps) {
  const { papers } = useStaffPapers(person.id);
  return (
    <QueryState query={papers} rows={4} errorText={t.hr.file.papers.loadError}>
      {(list) => <PapersList person={person} list={list} />}
    </QueryState>
  );
}
