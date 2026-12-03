import type { LessonView, StatusRouteEvent } from '@ab/schedule';

export interface LessonActionsProps {
  lesson: LessonView;
  /** Toast text after a confirm / status change. */
  onDone: (message: string) => void;
  /** Admin only: open the cancel / reschedule forms. Teachers get neither (docs/10 §3 guards). */
  onCancel?: () => void;
  onReschedule?: () => void;
  /** Admin: change the days of the lesson's assistant course (course_subscription_id). */
  onChangeCourse?: () => void;
  /** A pending proposal's accept is the primary above, so the confirm is outlined. */
  proposalLeads?: boolean;
  /** The teacher confirms her own attendance (docs/46 D1); pre-start excuses are admin-only. */
  teacher?: boolean;
  /** 48px on phones either way (docs/07); teacher surfaces keep 48px on desktop too. */
  size?: 'md' | 'lg';
}

export interface LessonActionsState {
  busy: boolean;
  error: Error | null;
  confirmable: boolean;
  stepDown: boolean;
  outcomes: StatusRouteEvent[];
  onConfirm: () => void;
  onOutcome: (event: StatusRouteEvent) => void;
  onChangeCourse?: () => void;
}
