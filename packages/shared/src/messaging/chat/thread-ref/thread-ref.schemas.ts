import { phoneE164 } from '@ab/core';
import { z } from 'zod';

/** HMAC-SHA256 (base64url) of the thread's E.164 phone: a teacher's only handle on a chat. */
export const THREAD_REF_RE = /^t_[A-Za-z0-9_-]{43}$/;
export const threadRefSchema = z.string().regex(THREAD_REF_RE, 'invalid_thread_ref');
export type ThreadRef = z.infer<typeof threadRefSchema>;

/**
 * A chat's key in a route or a response: staff get the E.164 phone, a teacher the thread ref
 * (docs/71 Part 2). The ref is tried first: the phone parser would read its digits as a number.
 */
export const threadKeySchema = z.union([threadRefSchema, phoneE164]);
export type ThreadKey = z.infer<typeof threadKeySchema>;
