import type { NoticeAction } from '../../RoomNotice';

export interface EndedOfferProps {
  /** The lesson's end while its room may still reopen (the server's), else null. */
  reopenUntil: string | null;
  /** The lesson whose reopened card is awaited; null for a meeting. */
  lessonId: string | null;
  /** The lesson's teacher or an admin (the staff app's host); null for anyone else. */
  reopen: (() => Promise<unknown>) | null;
  /** Back to the preview with a fresh token. */
  onAgain: () => void;
  onBack: () => void;
}

export interface EndedOfferView {
  detail: string;
  busy: boolean;
  again: NoticeAction | undefined;
}
