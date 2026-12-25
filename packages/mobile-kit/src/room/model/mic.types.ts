import type { CamMicAnswer, MediaAnswer } from './room-types';

/** How turning the microphone on or off went; `refused` = the phone's permission said no. */
export type MicTurn = 'done' | 'refused' | 'failed';

/** Why no one hears this person: not allowed yet, only the settings help, or it did not start. */
export type MicProblem = Exclude<MediaAnswer, 'granted'> | 'failed';

/** What the phone allows this room: read, and asked for. */
export interface CamMic {
  answer: CamMicAnswer;
  /** A check's result, on opening and on each return to the app; returns what now holds. */
  seen: (now: CamMicAnswer) => CamMicAnswer;
  ask: () => Promise<CamMicAnswer>;
  askMic: () => Promise<MediaAnswer>;
}
