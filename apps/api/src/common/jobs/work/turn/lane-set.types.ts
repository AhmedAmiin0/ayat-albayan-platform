import type { LaneTurnsOptions } from './lane-turns.types';

/** What a delivery runs for one lane. */
export interface RunningLane {
  start(): void;
  look(): Promise<void>;
  /** What is in hand may end within `graceMs`; then it is given back. */
  stop(graceMs: number): Promise<void>;
}

export type OwnLane = Pick<LaneTurnsOptions, 'lane' | 'takers'>;
