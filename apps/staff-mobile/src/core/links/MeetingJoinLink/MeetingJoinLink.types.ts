export interface MeetingJoinLinkProps {
  /** The meeting's token, already in its schema's shape. */
  token: string;
}

export interface MeetingJoinLinkView {
  /** The meeting's web page once its tab could not open either; null while a way in is opening. */
  failedUrl: string | null;
  goHome: () => void;
}
