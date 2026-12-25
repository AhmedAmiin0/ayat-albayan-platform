import { createHmac } from 'node:crypto';
import { agoraUidSchema } from '@ab/schedule';
import { z } from 'zod';
import { safeEqual } from '@/common/infra/crypto/safe-equal';
import type { AgoraEnv } from '@/config/env/env.agora';
import type { SeatProof } from './seat-pass.types';

type Keys = Pick<AgoraEnv, 'appCertificate'>;

// A pass is a bearer secret, as a LiveKit token is: it goes in a body, never in a URL or a log.

/** The longest lesson: whoever stays longer joins again. */
const PASS_TTL_S = 6 * 3600;
const S_MS = 1000;

/** The pass key, derived from the certificate, so nothing else signed with it reads as a pass. */
const keyOf = ({ appCertificate }: Keys): Buffer =>
  createHmac('sha256', appCertificate).update('classroom-seat-pass-v1').digest();

const sign = (keys: Keys, said: string): string =>
  createHmac('sha256', keyOf(keys)).update(said).digest('base64url');

const saidOf = ({ room, uid }: SeatProof, exp: number): string => `${uid}.${exp}.${room}`;

/** `<uid>.<exp>.<room>.<signature>`; exp in Unix seconds. */
const passSchema = z
  .string()
  .regex(/^\d{1,10}\.\d{1,12}\.[\w-]+\.[\w-]{43}$/)
  .transform((pass): unknown => pass.split('.'))
  .pipe(
    z.tuple([z.coerce.number().pipe(agoraUidSchema), z.coerce.number(), z.string(), z.string()]),
  );

export function signPass(keys: Keys, seat: SeatProof, now: Date): string {
  const said = saidOf(seat, Math.floor(now.getTime() / S_MS) + PASS_TTL_S);
  return `${said}.${sign(keys, said)}`;
}

/** The seat a pass was signed for; null when it is not ours, was changed, or has ended. */
export function verifyPass(keys: Keys, pass: string, now: Date): SeatProof | null {
  const parsed = passSchema.safeParse(pass);
  if (!parsed.success) return null;
  const [uid, exp, room, signature] = parsed.data;
  const ours = safeEqual(signature, sign(keys, saidOf({ room, uid }, exp)));
  return ours && exp * S_MS > now.getTime() ? { room, uid } : null;
}
