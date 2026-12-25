import type { StaffFile } from '@ab/shared';
import { useRef, useState } from 'react';
import { usePermissions } from '@ab/web-kit';
import { useStaffPapers } from '@/features/people/staff/api';
import { useLostFocus } from '@/features/people/staff/focus';
import type { FileTask } from '@/features/people/staff/records/StaffFilePage/FileDialogs';
import { fileTabs, looksEmpty } from './staff-file-view.helpers';

export function useStaffFileView(person: StaffFile) {
  const [task, setTask] = useState<FileTask>(null);
  const { can } = usePermissions();
  const { allowed, papers } = useStaffPapers(person.id);
  const title = useRef<HTMLDivElement>(null);
  useLostFocus(title, task !== null);
  const contract = person.contracts !== undefined;
  const count = papers.data?.papers.length;
  const isEmpty = looksEmpty(person, allowed ? count : 0);
  /** null: without staff.write nothing here is changed. */
  const starter = (next: FileTask) => (can('staff.write') ? () => setTask(next) : null);
  return {
    head: {
      titleRef: title,
      onEnd: person.ended_on === null ? starter('end') : null,
      onRemove: isEmpty ? starter('remove') : null,
    },
    tabs: fileTabs({ contract, papers: allowed, count }),
    onEdit: starter('edit'),
    onUndo: starter('undo'),
    task,
    close: () => setTask(null),
  };
}
