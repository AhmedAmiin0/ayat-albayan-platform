import type { CamMicAnswer } from '../room-types';
import type { MediaAnswer, MediaRefusal, MicOffWhy, RefusedDevices } from './mic.schemas';

/** One's own microphone off in the room, as its notice shows it. */
export interface MicOff {
  problem: MicOffWhy;
  /** The person's own new try is running. */
  trying: boolean;
  /** Grows each time it is to be read out, also with the same words. */
  said: number;
}

/** One's own camera refused by the phone in the room, as its notice shows it. */
export interface CamOff {
  problem: MediaRefusal;
  /** Grows each time it is to be read out, also with the same words. */
  said: number;
}

/** What the phone refuses of what is wanted before joining; both devices make one refusal. */
export interface Refusal {
  devices: RefusedDevices;
  why: MediaRefusal;
}

/** What the phone allows this room: read, and asked for. */
export interface CamMic {
  answer: CamMicAnswer;
  /** The newest answer, also one that came after this render. */
  now: () => CamMicAnswer;
  /** A check's result, on opening and on each return to the app; returns what now holds. */
  seen: (now: CamMicAnswer) => CamMicAnswer;
  ask: () => Promise<CamMicAnswer>;
  /** A question is out, its answer not here yet. */
  asking: () => boolean;
  /** Asks only when the microphone is not allowed yet. */
  askMic: () => Promise<MediaAnswer>;
  /** Asks only when the camera is not allowed yet, and for it alone. */
  camAllowed: () => Promise<boolean>;
  /** After it «blocked» no longer holds: the settings may let the phone ask again. */
  openSettings: () => void;
}
