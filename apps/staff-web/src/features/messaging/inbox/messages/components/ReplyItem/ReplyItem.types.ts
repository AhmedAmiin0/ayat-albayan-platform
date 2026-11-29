export interface ReplyItemProps {
  /** Why reply is off, or null when it is on. */
  blocked: string | null;
  onReply: () => void;
  className: string;
}
