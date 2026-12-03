import type { StudentLabel } from '@ab/shared';
import type { PanelStudent } from '@/features/messaging/inbox/sales/SubscribePanel/SubscribePanel.types';

export interface StudentItemProps {
  student: PanelStudent;
  onPick: (student: StudentLabel) => void;
}
