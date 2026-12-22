import type { EndedRoom } from '@ab/web-kit/classroom/closing/RoomClosing/RoomClosing.types';

export interface EndedOfferProps {
  ended: EndedRoom;
  /** A fresh join: after a reopen, a retry, or a reopened card. */
  onRejoin: (() => void) | undefined;
  onBack: (() => void) | undefined;
  /** The page's own join is under way (a retry or the rejoin). */
  joining: boolean;
}

export interface EndedOfferView {
  detail: string;
  /** The offer's one action; null after the lesson time. */
  again: { label: string; onPress: () => void } | null;
  busy: boolean;
  /** The button's words while busy: reopening, or the join that follows. */
  busyLabel: string;
  failure: string | null;
}
