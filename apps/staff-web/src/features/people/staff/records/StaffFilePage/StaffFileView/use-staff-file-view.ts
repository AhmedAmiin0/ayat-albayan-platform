import { useRef, useState } from 'react';
import { usePermissions } from '@ab/web-kit';
import { useStaffPapers } from '@/features/people/staff/api';
import { useLostFocus } from '@/features/people/staff/records/focus';
import type { FileTask } from '@/features/people/staff/records/StaffFilePage/FileDialogs';
import { fileTabs } from './staff-file-view.helpers';
import type { StaffFileViewProps } from './StaffFileView.types';

export function useStaffFileView({ person }: StaffFileViewProps) {
  const [task, setTask] = useState<FileTask>(null);
  const { can } = usePermissions();
  const { allowed, papers } = useStaffPapers(person.id);
  const title = useRef<HTMLDivElement>(null);
  useLostFocus(title, task !== null);
  const contract = person.contracts !== undefined;
  /** null: without staff.write nothing here is changed. */
  const starter = (next: FileTask) => (can('staff.write') ? () => setTask(next) : null);
  return {
    title,
    tabs: fileTabs({ contract, papers: allowed, count: papers.data?.papers.length }),
    onEdit: starter('edit'),
    onEnd: person.ended_on === null ? starter('end') : null,
    onUndo: starter('undo'),
    task,
    close: () => setTask(null),
  };
}
