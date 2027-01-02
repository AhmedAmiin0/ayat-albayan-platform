import type { LiveControls } from '../RoomLive.types';

export interface StaffNoticeProps {
  controls: Pick<LiveControls, 'mutedByStaff' | 'camByStaff' | 'closeStaffNotice'>;
}
