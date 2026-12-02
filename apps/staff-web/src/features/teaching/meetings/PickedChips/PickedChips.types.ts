import type { MeetingStudent } from '@/features/teaching/meetings/instant/instant-form';

export interface PickedChipsProps {
  picked: readonly MeetingStudent[];
  onPicked: (students: MeetingStudent[]) => void;
}
