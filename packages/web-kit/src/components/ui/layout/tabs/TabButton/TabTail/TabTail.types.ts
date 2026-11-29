export interface TabTailProps {
  /** An unread count drawn as a green badge; none = no badge. */
  badge?: number;
  /** A neutral total, read like a page number; none = no count. */
  count?: number;
  /** The fihris draws a dotted leader from the label to its count. */
  vertical: boolean;
}
