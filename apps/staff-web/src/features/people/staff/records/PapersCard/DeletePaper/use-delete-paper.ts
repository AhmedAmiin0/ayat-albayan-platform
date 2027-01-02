import { t } from '@ab/web-kit';
import { paperWritesOf, useHrWrite } from '@/features/people/staff/api';
import { paperInText } from '@/features/people/staff/records/PapersCard/paper-text';
import type { DeletePaperProps } from './DeletePaper.types';

const D = t.hr.papers.deleteDialog;

export function useDeletePaper({ personId, paper, onClose }: DeletePaperProps) {
  const remove = useHrWrite(paperWritesOf(personId).remove);
  return {
    remove,
    title: t.hr.file.papers.delete.title.replace('{name}', paperInText(paper)),
    text: paper.backed_up === true ? D.copyStays : D.gone,
    onYes: () => remove.mutate(paper, { onSuccess: onClose }),
  };
}
