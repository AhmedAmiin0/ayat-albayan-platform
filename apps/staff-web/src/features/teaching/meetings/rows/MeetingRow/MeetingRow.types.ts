import type { MeetingView } from '@ab/schedule';

export interface MeetingRowProps {
  meeting: MeetingView;
  tz: string;
}

export interface MeetingConfirm {
  title: string;
  description: string;
  yes: string;
  onYes: () => void;
  pending: boolean;
  failed: boolean;
}
