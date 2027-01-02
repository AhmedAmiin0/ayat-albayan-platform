import { AcceptDialog } from '@/features/people/staff/records/PapersCard/AcceptDialog';
import { DeletePaper } from '@/features/people/staff/records/PapersCard/DeletePaper';
import { PaperDialog } from '@/features/people/staff/records/PapersCard/PaperDialog';
import type { PaperTasksProps } from './PaperTasks.types';

/** The one dialog that is open over the papers, if any. */
export function PaperTasks({ person, list, task, onClose }: PaperTasksProps) {
  if (task?.do === 'add') {
    return <PaperDialog person={person} list={list} kindId={task.kindId} onClose={onClose} />;
  }
  if (task?.do === 'accept') {
    return <AcceptDialog personId={person.id} list={list} paper={task.paper} onClose={onClose} />;
  }
  if (task?.do === 'delete') {
    return <DeletePaper personId={person.id} paper={task.paper} onClose={onClose} />;
  }
  return null;
}
