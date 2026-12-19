export interface InAppNoticeProps {
  /** navigator.userAgent: the notice shows only in a chat app's own browser. */
  ua: string;
  /** The room page's own address, opened in Chrome or copied. */
  href: string;
  /** Leaves the room before Chrome opens: the in-app browser keeps this page alive behind it. */
  onLeave: () => void;
  /** Kept by the page, so a rejoin does not bring a closed notice back. */
  closed: boolean;
  onClose: () => void;
}

/** What a page passes the room to show the notice: its closed state, kept across rejoins. */
export type InAppSlot = Pick<InAppNoticeProps, 'closed' | 'onClose'>;
