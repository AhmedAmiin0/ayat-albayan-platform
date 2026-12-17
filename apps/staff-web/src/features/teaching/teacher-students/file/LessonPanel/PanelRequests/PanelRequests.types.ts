export interface PanelRequestsProps {
  studentId: string;
  /** Her zone: the lesson's and the proposed times read in it. */
  tz: string;
  /** The chat window read's server_now: it decides which days the lesson read covers. */
  serverNow: string | undefined;
  /** After an answer: the panel's notice and its reads refresh. */
  onDone: (message: string) => void;
}

export interface PanelRequestItem {
  requestId: string;
  /** «The guardian asked to move the lesson of Thursday 5:00 pm». */
  title: string;
  /** «Proposed time: Friday 6:00 pm». */
  proposed: string;
  /** The family's own note, in words, or null. */
  note: string | null;
}

export interface PanelRequestsView {
  items: PanelRequestItem[];
  accept: (requestId: string) => void;
  decline: (requestId: string, note?: string) => void;
  /** The request whose answer is on its way. */
  pendingId: string | null;
  /** Why the last answer was refused, in words. */
  error: string | null;
}
