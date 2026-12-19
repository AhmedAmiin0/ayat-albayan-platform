import type { RingButtonView } from '@ab/client-core';
import type { PortalLesson, PortalStudent } from '@ab/shared';

export interface TeacherRingProps {
  lesson: PortalLesson;
  student: PortalStudent;
}

export interface TeacherRingView {
  view: RingButtonView;
  teacher: string;
  refusal: string | null;
  busy: boolean;
  ring: () => void;
}
