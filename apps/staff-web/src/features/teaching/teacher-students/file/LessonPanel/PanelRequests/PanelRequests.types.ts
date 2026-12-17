import type { FamilyRequestsView } from '@ab/client-core';

export interface PanelRequestsProps {
  studentId: string;
  /** Her zone: the lesson's and the proposed times read in it. */
  tz: string;
  /** The chat window read's server_now: it decides which days the lesson read covers. */
  serverNow: string | undefined;
  /** After an answer: the panel's notice and its reads refresh. */
  onDone: (message: string) => void;
}

export type PanelRequestsView = FamilyRequestsView;
