import { Cartouche, PageHead, t } from '@ab/web-kit';
import { HrOff } from '@/features/people/staff/HrOff';
import type { StaffFilePageProps } from './StaffFilePage.types';
import { useStaffFilePage } from './use-staff-file-page';

/** /admin/staff/:staffId: one person's file. */
export function StaffFilePage(props: StaffFilePageProps) {
  const { readable, id } = useStaffFilePage(props);
  if (!readable) return <HrOff />;
  return (
    <PageHead data-staff-id={id}>
      <Cartouche>{t.hr.parts.staff_file.name}</Cartouche>
    </PageHead>
  );
}
