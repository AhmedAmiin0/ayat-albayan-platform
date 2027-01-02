/** What one's own devices need of the room's state. */
export interface LocalPorts {
  /** Something changed that the grid shows. */
  emit: () => void;
  /** The room is left, closed or dropped: no device opens behind it. */
  over: () => boolean;
  /** Resolves once LiveKit is not reconnecting. */
  steady: () => Promise<void>;
}
