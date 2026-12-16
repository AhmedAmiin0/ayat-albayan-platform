import type { StudentLabel as PickedStudent } from '@ab/shared';

export interface SubscribeOffersProps {
  /** The booked students not subscribed yet. */
  targets: readonly PickedStudent[];
  /** Several booked students: each offer names its student. */
  named: boolean;
  onSubscribed: (student: PickedStudent) => void;
}

/** What SubscribeOffers renders: one offer per student and the dialog of the one picked. */
export interface SubscribeOffersView {
  offers: readonly { student: PickedStudent; label: string; open: () => void }[];
  /** The open dialog: its student, and what saving does; null when closed. */
  dialog: { student: PickedStudent; saved: () => void } | null;
  close: () => void;
}
