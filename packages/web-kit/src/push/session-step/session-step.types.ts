import type { AuthChangeEvent } from '@supabase/supabase-js';

export interface SessionChange {
  event: AuthChangeEvent;
  /** The user this tab knew before the event. */
  prev: string | null;
  /** The user the event's session carries. */
  next: string | null;
}

export interface SessionStep {
  userId: string | null;
  /** Drop this browser's subscription and the tab memories: the session ended or changed hands. */
  drop: boolean;
  /** Re-bind an existing subscription to the session found on load. */
  rebind: boolean;
}
