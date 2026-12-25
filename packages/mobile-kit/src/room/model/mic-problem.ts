import type { MicProblem, MicTurn } from './mic.types';
import type { CamMicAnswer, MediaAnswer, MediaWish } from './room-types';

const REFUSED: Record<MediaAnswer, MicProblem | null> = {
  granted: null,
  denied: 'denied',
  blocked: 'blocked',
};

/** iOS never asks twice, and Android was asked just before: only the settings are left. */
const AFTER: Record<MicTurn, MicProblem | null> = {
  done: null,
  refused: 'blocked',
  failed: 'failed',
};

export const problemOf = (answer: MediaAnswer): MicProblem | null => REFUSED[answer];
export const problemAfter = (turn: MicTurn): MicProblem | null => AFTER[turn];

/** A microphone left off on purpose is no problem. */
export const joinProblem = (
  answer: CamMicAnswer,
  wanted: MediaWish,
  turn: MicTurn,
): MicProblem | null => (wanted.mic ? (problemOf(answer.mic) ?? problemAfter(turn)) : null);

/** The microphone as joining would have it: never on while the phone refuses it. */
export const micBefore = (answer: MediaAnswer, wanted: boolean) => ({
  on: wanted && answer === 'granted',
  problem: wanted ? problemOf(answer) : null,
});

const kept = (before: MediaAnswer, now: MediaAnswer): MediaAnswer =>
  before === 'blocked' && now === 'denied' ? 'blocked' : now;

/** Android's check says only allowed or not, so what the question answered as blocked stays so. */
export const keptAnswer = (before: CamMicAnswer, now: CamMicAnswer): CamMicAnswer => ({
  mic: kept(before.mic, now.mic),
  cam: kept(before.cam, now.cam),
});
