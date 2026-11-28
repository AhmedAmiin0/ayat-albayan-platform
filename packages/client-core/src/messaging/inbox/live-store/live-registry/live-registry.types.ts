import type { LiveKey } from '../../inbox-live';

export interface LiveRegistry {
  /** Keys on screen now. */
  watched: () => LiveKey[];
  /** This key is on screen now. */
  isWatched: (key: LiveKey) => boolean;
  /** On screen again: true when a change came meanwhile (refresh it now). */
  watch: (key: LiveKey) => boolean;
  unwatch: (key: LiveKey) => void;
  forget: (key: LiveKey) => void;
  /** A change for this key: true to refresh now; otherwise it is marked dirty if seen. */
  route: (key: LiveKey) => boolean;
}
