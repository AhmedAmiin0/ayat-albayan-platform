import type { CamMicAnswer, MediaAnswer } from './room-types';

/** How turning the microphone on or off went; `refused` = the phone's permission said no. */
export type MicTurn = 'done' | 'refused' | 'failed';

/** Why no one hears this person: not allowed yet, only the settings help, or it did not start. */
export type MicProblem = Exclude<MediaAnswer, 'granted'> | 'failed';

/** One's own microphone off in the room, as its notice shows it. */
export interface MicOff {
  /** `off`: allowed since, and left off until the person turns it on. */
  problem: MicProblem | 'off';
  /** The person's own new try is running. */
  trying: boolean;
  /** Grows each time it is to be read out, also with the same words. */
  said: number;
}

/** What the phone refuses of what is wanted before joining; both devices make one refusal. */
export interface Refusal {
  devices: 'mic' | 'cam' | 'both';
  why: Exclude<MediaAnswer, 'granted'>;
}

/** What the phone allows this room: read, and asked for. */
export interface CamMic {
  answer: CamMicAnswer;
  /** The newest answer, also one that came after this render. */
  now: () => CamMicAnswer;
  /** A check's result, on opening and on each return to the app; returns what now holds. */
  seen: (now: CamMicAnswer) => CamMicAnswer;
  ask: () => Promise<CamMicAnswer>;
  askMic: () => Promise<MediaAnswer>;
}
