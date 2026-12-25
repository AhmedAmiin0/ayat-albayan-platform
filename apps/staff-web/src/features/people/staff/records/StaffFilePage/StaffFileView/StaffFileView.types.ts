import type { StaffFile } from '@ab/shared';
import type { StaffFilePageProps } from '@/features/people/staff/records/StaffFilePage/StaffFilePage.types';

export interface StaffFileViewProps extends Pick<StaffFilePageProps, 'tab' | 'onTab'> {
  person: StaffFile;
}
