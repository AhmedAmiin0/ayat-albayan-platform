import type { StaffFile } from '@ab/shared';
import type { StaffFilePageProps } from '@/features/people/staff/records/StaffFilePage/StaffFilePage.types';

export interface StaffFileViewProps extends Omit<StaffFilePageProps, 'id'> {
  person: StaffFile;
}
