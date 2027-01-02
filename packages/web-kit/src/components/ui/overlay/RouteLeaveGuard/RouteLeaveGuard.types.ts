export interface RouteLeaveGuardProps {
  /** Leaving for another page asks first. */
  when: boolean;
  /** Everything typed is already saved: closing the tab does not ask, and leaving is no danger. */
  lossless?: boolean;
  words: { title: string; body: string; stay: string; leave: string };
  /** The stay button was pressed (Escape only closes the question). */
  onStay?: () => void;
}
