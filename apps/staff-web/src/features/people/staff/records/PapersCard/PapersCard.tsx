import { QueryState, t } from '@ab/web-kit';
import type { PapersCardProps } from './PapersCard.types';
import { PapersList } from './PapersList';
import { usePapersCard } from './use-papers-card';

/** One person's papers (docs/81 §6); only whoever holds staff.papers gets this far. */
export function PapersCard({ person }: PapersCardProps) {
  const { papers } = usePapersCard(person.id);
  return (
    <QueryState query={papers} rows={4} errorText={t.hr.file.papers.loadError}>
      {(list) => <PapersList person={person} list={list} />}
    </QueryState>
  );
}
