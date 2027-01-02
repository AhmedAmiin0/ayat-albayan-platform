export interface JoinTargetProps {
  /** The signed teacher join token, already in its schema's shape. */
  token: string;
  /** The link as it was sent. */
  url: string;
}

export interface JoinTargetView {
  /**
   * The link for the invalid-link screen's browser tab once the way in failed: the meeting link
   * when its tab could not open, else the sent link (an unknown, expired or another teacher's
   * token, a refused room join, or no answer from the API). null while the way in is opening.
   */
  failedUrl: string | null;
  /** The sentence that says when our room opens, when it is not open yet; null otherwise. */
  notOpen: string | null;
  goHome: () => void;
}
