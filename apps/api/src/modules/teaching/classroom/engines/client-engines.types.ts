import type { ClientEngine } from '@ab/schedule';

/** Part of every join's input. */
export interface EngineAware {
  /** What the client can run besides LiveKit; absent = nothing, as an installed app. */
  engines?: readonly ClientEngine[];
}

export interface JoinCaller {
  ip: string;
  engines: ClientEngine[];
}
