import { Cartouche, PageHead, t } from '@ab/web-kit';
import { HrOff } from '@/features/people/staff/HrOff';
import type { StaffPageProps } from './StaffPage.types';
import { useStaffPage } from './use-staff-page';

export function StaffPage(props: StaffPageProps) {
  const { readable } = useStaffPage(props);
  if (!readable) return <HrOff />;
  return (
    <PageHead>
      <Cartouche>{t.hr.parts.module.name}</Cartouche>
    </PageHead>
  );
}
