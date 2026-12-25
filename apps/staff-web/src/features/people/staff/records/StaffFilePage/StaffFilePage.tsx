import { QueryState, t } from '@ab/web-kit';
import { HrOff } from '@/features/people/staff/HrOff';
import type { StaffFilePageProps } from './StaffFilePage.types';
import { StaffFileView } from './StaffFileView';
import { useStaffFilePage } from './use-staff-file-page';

/** /admin/staff/:staffId: one person's file (board StaffFile, docs/81 §6). */
export function StaffFilePage(props: StaffFilePageProps) {
  const { found, file } = useStaffFilePage(props);
  if (!found) return <HrOff />;
  return (
    <QueryState query={file} rows={6} errorText={t.hr.file.loadError}>
      {(person) => (
        <StaffFileView
          person={person}
          tab={props.tab}
          onTab={props.onTab}
          onRemoved={props.onRemoved}
        />
      )}
    </QueryState>
  );
}
