import type { FamilyRequestsView } from '@ab/client-core';

/** The student, her zone, the window's server_now and what follows an answer. */
export interface PanelRequestsProps {
  studentId: string;
  tz: string;
  serverNow: string | undefined;
  onDone: (message: string) => void;
}

export type PanelRequestsView = FamilyRequestsView;
