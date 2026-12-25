import { z } from 'zod';
import type { CamMicAnswer, MediaWish } from '../room-types';
import { mediaAnswer, micProblem, micTurn } from './mic.schemas';
import type { MediaAnswer, MicProblem, MicTurn } from './mic.schemas';
import type { Refusal } from './mic.types';

const REFUSED = z
  .record(mediaAnswer, micProblem.nullable())
  .readonly()
  .decode({ granted: null, denied: 'denied', blocked: 'blocked' });

/** iOS never asks twice, and Android was asked just before: only the settings are left. */
const AFTER = z
  .record(micTurn, micProblem.nullable())
  .readonly()
  .decode({ done: null, refused: 'blocked', failed: 'failed' });

export const problemOf = (answer: MediaAnswer): MicProblem | null => REFUSED[answer];
export const problemAfter = (turn: MicTurn): MicProblem | null => AFTER[turn];

/** A microphone left off on purpose is no problem. */
export const joinProblem = (
  answer: CamMicAnswer,
  wanted: MediaWish,
  turn: MicTurn,
): MicProblem | null => (wanted.mic ? (problemOf(answer.mic) ?? problemAfter(turn)) : null);

const DEVICES = ['mic', 'cam'] as const;

/** Read from the answers as they are now; one device blocked sends both to the settings. */
export function refusalOf(answer: CamMicAnswer, wanted: MediaWish): Refusal | null {
  const refused = DEVICES.filter((device) => wanted[device] && answer[device] !== 'granted');
  const [first, second] = refused;
  if (!first) return null;
  const blocked = refused.some((device) => answer[device] === 'blocked');
  return { devices: second ? 'both' : first, why: blocked ? 'blocked' : 'denied' };
}

const kept = (before: MediaAnswer, now: MediaAnswer): MediaAnswer =>
  before === 'blocked' && now === 'denied' ? 'blocked' : now;

/** Android's check says only allowed or not, so what the question answered as blocked stays so. */
export const keptAnswer = (before: CamMicAnswer, now: CamMicAnswer): CamMicAnswer => ({
  mic: kept(before.mic, now.mic),
  cam: kept(before.cam, now.cam),
});
