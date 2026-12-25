export interface Stoppable {
  stop: () => Promise<unknown>;
}

export type StopOutcome = 'stopped' | 'timed-out';
