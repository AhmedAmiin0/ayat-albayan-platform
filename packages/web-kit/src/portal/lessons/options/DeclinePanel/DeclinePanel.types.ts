import type { PortalLesson } from '@ab/shared';

export interface DeclinePanelProps {
  lesson: PortalLesson;
  busy: boolean;
  onDecline: (reason: string) => void;
  onBack: () => void;
}
