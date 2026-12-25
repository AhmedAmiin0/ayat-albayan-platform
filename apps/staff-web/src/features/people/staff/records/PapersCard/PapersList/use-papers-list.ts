import { useRef, useState } from 'react';
import { useLostFocus } from '@/features/people/staff/focus';
import type { PaperTask } from '@/features/people/staff/records/PapersCard/papers-card.types';
import { missingKinds, waitingFirst } from './papers-list.helpers';
import type { PapersListProps } from './PapersList.types';

export function usePapersList({ person, list }: PapersListProps) {
  const [task, setTask] = useState<PaperTask | null>(null);
  const card = useRef<HTMLElement>(null);
  useLostFocus(card, task !== null);
  const missing = missingKinds(list, person);
  return {
    card,
    task,
    setTask,
    papers: waitingFirst(list.papers),
    missing,
    isEmpty: list.papers.length + missing.length === 0,
    addAny: () => setTask({ do: 'add', kindId: null }),
    close: () => setTask(null),
  };
}
