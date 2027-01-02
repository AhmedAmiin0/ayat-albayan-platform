import type { CamMicAnswer } from '../room-types';
import type {
  MediaAnswer,
  MediaRefusal,
  MicOffWhy,
  MicProblem,
  MicTurn,
  RefusedDevices,
} from './mic.schemas';

/** One's own microphone off in the room, as its notice shows it. */
export interface MicOff {
  problem: MicOffWhy;
  /** The person's own new try is running. */
  trying: boolean;
  /** Grows each time it is to be read out, also with the same words. */
  said: number;
}

/** One's own camera off in the room though it was asked for, as its notice shows it. */
export interface CamOff {
  problem: MicProblem;
  /** The person's own new try is running. */
  trying: boolean;
  /** It answers a press on the camera, so it stands before the microphone's. */
  pressed: boolean;
  /** Grows each time it is to be read out, also with the same words. */
  said: number;
}

/** How each device went as the room opened; `done` also for one that was not asked for. */
export interface JoinTurns {
  mic: MicTurn;
  cam: MicTurn;
}

/** Why a device that was asked for did not start as the room opened. */
export interface JoinProblems {
  mic: MicProblem | null;
  cam: MicProblem | null;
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
  /** The question that is out, its answer not here yet; null when none is. */
  asking: () => Promise<unknown> | null;
  /** Asks only when the microphone is not allowed yet. */
  askMic: () => Promise<MediaAnswer>;
  /** Asks only when the camera is not allowed yet, and for it alone. */
  camAllowed: () => Promise<boolean>;
  /** After it «blocked» no longer holds: the settings may let the phone ask again. */
  openSettings: () => void;
}
