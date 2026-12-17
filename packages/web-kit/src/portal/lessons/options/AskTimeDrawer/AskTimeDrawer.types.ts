import type { PortalLesson, PortalStudent } from '@ab/shared';

export interface AskTimeDrawerProps {
  lesson: PortalLesson;
  student: PortalStudent;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSend: (ask: { startsAt: string; note: string }) => void;
}
