import type { AgoraEnv } from '@/config/env/env.agora';
import type { SeatProof } from './seat-pass.types';

/** The seat a pass was signed for; null when it is not ours, was changed, or has ended. */
export function verifyPass(
  _config: Pick<AgoraEnv, 'appCertificate'>,
  _pass: string,
  _now: Date,
): SeatProof | null {
  return null;
}
