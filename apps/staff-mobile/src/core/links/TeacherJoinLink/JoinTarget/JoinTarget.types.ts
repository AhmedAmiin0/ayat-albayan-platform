export interface JoinTargetProps {
  /** The signed teacher join token, already in its schema's shape. */
  token: string;
  /** The link as it was sent. */
  url: string;
}

export interface JoinTargetView {
  /** The token is unknown, expired, another teacher's, or the API could not answer. */
  failed: boolean;
  /** The lesson's in-app room once the answer says it is held in the classroom. */
  roomHref: string | null;
  goHome: () => void;
}
