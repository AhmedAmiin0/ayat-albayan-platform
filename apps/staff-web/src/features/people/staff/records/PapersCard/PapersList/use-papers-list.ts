import { useRef, useState } from 'react';
import { useLostFocus } from '@/features/people/staff/focus';
import { offeredKinds } from '@/features/people/staff/records/PapersCard/PaperDialog';
import type { PaperTask } from '@/features/people/staff/records/PapersCard/papers-card.types';
import { missingKinds, waitingFirst } from './papers-list.helpers';
import type { PapersListProps } from './PapersList.types';

export function usePapersList({ person, list }: PapersListProps) {
  const [task, setTask] = useState<PaperTask | null>(null);
  const card = useRef<HTMLElement>(null);
  useLostFocus(card, task !== null);
  const missing = missingKinds(list, person);
  const isEmpty = list.papers.length + missing.length === 0;
  const replaced = list.replaced ?? [];
  return {
    card,
    task,
    setTask,
    papers: waitingFirst(list.papers),
    missing,
    replaced,
    isEmpty,
    hasRows: !isEmpty || replaced.length > 0,
    /** Without a kind to choose the form could never be saved. */
    canAdd: offeredKinds(list, person).length > 0,
    addAny: () => setTask({ do: 'add', kindId: null }),
    close: () => setTask(null),
  };
}
