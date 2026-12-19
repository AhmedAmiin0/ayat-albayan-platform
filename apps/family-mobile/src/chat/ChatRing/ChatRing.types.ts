export interface ChatRingProps {
  studentId: string;
}

export interface ChatRingView {
  /** The lesson whose call window is open now; null outside it. */
  lessonId: string | null;
}
