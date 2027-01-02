import type { JoinState } from '@ab/schedule';
import type { ClockCycle } from '@ab/time';

/** The server's time and the clock the page writes in. */
export interface RefusalClock {
  now: Date;
  cycle: ClockCycle;
}

/** What a join refused for its time means by now, and the line that says when the room opens. */
export interface RefusedWindow {
  state: JoinState;
  opens: string;
}
