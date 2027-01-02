import { t } from '@ab/web-kit';
import { staffWrites, useHrWrite } from '@/features/people/staff/api';
import type { RemoveFileDialogProps } from './RemoveFileDialog.types';

/** The page is left before the reads go stale, or it would ask for the deleted file again. */
export function useRemoveFileDialog({ person, onRemoved }: RemoveFileDialogProps) {
  const remove = useHrWrite(staffWrites.remove, onRemoved);
  return {
    remove,
    title: t.hr.file.remove.title.replace('{name}', person.name),
    onYes: () => remove.mutate(person.id),
  };
}
