export interface InAppNoticeProps {
  /** navigator.userAgent: the notice shows only in a chat app's own browser. */
  ua: string;
  /** The room page's own address, opened in Chrome or copied. */
  href: string;
}

export type CopyState = 'idle' | 'copied' | 'failed';
