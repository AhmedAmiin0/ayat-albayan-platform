export interface RenewalOldReminderProps {
  /** What the resting yes is described by. */
  id: string;
  isStopped: boolean;
  onStopped: (isStopped: boolean) => void;
}
