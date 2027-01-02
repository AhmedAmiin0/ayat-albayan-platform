import { z } from 'zod';
import type { MicTurn } from '../../model/mic';

/** A device that cannot turn on (refused, busy) stays off: never a failed join or a thrown tap. */
export const quiet = async (on: () => Promise<unknown>): Promise<boolean> =>
  on().then(
    () => true,
    () => false,
  );

/** The WebRTC fork rejects a refused permission with its own object, not an Error. */
const refusal = z.object({
  name: z.enum(['SecurityError', 'NotAllowedError']),
});

export const turnOf = (e: unknown): MicTurn =>
  refusal.safeParse(e).success ? 'refused' : 'failed';
