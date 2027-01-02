import { z } from 'zod';
import { signPair, verifyPair } from '@/common/http/pair-token';

// The teacher's links of one lesson, a button to join, a button to Meet and the address written in
// a text: each purpose has its own signing context, so a token of one never opens another, and
// report or feedback tokens never verify.

/** The join link outlives the lesson's end by two hours (a late or overrunning lesson). */
export const JOIN_GRACE_MS = 2 * 3_600_000;

/** How long after its planned end a lesson may still be held: how far one is moved at most. */
const MOVED_LIFE_MS = 90 * 24 * 3_600_000;

const purposeSchema = z.enum(['join', 'meet', 'page']);
type LinkPurpose = z.infer<typeof purposeSchema>;

const CONTEXT = z
  .record(purposeSchema, z.string())
  .readonly()
  .decode({ join: 'teacher-join|', meet: 'teacher-meet|', page: 'teacher-page|' });

interface JoinPayload {
  lessonId: string;
  teacherId: string;
  /** Unix seconds. */
  exp: number;
}

const keyOf = (secret: string, purpose: LinkPurpose) => ({ secret, context: CONTEXT[purpose] });

/** Unix seconds: the lesson's end + JOIN_GRACE_MS. */
export const joinExpiry = (endsAt: string): number =>
  Math.floor((Date.parse(endsAt) + JOIN_GRACE_MS) / 1000);

/**
 * Unix seconds: a written link's. A lesson moved to another day keeps the texts already sent;
 * whether the app still opens one is read from the lesson at each press (stillOpen).
 */
export const movedExpiry = (endsAt: string): number =>
  Math.floor((Date.parse(endsAt) + MOVED_LIFE_MS) / 1000);

const signer =
  (purpose: LinkPurpose) =>
  (secret: string, p: JoinPayload): string =>
    signPair(keyOf(secret, purpose), { a: p.lessonId, b: p.teacherId, exp: p.exp });

/** The payload of a valid, unexpired token; null otherwise (one answer, nothing learnt). */
const verifier =
  (purpose: LinkPurpose) =>
  (secret: string, token: string, now: Date): JoinPayload | null => {
    const r = verifyPair(keyOf(secret, purpose), token, now);
    return r.ok ? { lessonId: r.payload.a, teacherId: r.payload.b, exp: r.payload.exp } : null;
  };

export const signTeacherJoin = signer('join');
export const verifyTeacherJoin = verifier('join');
export const signTeacherMeet = signer('meet');
export const verifyTeacherMeet = verifier('meet');
/**
 * The address in a text or a calendar entry, which anyone may be shown: in a browser it is the
 * classroom page and its sign-in, and only the app reads the lesson, for its signed-in teacher.
 */
export const signTeacherPage = signer('page');
export const verifyTeacherPage = verifier('page');

/** Either link on /join/: a text's or a button's. */
export const verifyTeacherLink: typeof verifyTeacherJoin = (secret, token, now) =>
  verifyTeacherPage(secret, token, now) ?? verifyTeacherJoin(secret, token, now);
