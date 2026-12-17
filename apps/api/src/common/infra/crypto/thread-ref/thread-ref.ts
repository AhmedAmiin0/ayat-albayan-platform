import { createHmac } from 'node:crypto';
import { Inject, Injectable, type Provider } from '@nestjs/common';
import { httpError } from '@/common/http/errors';
import { loadEnv } from '@/config/env/env';
import type { ThreadKeys } from './thread-ref.types';

export const THREAD_REF_SECRET = Symbol('THREAD_REF_SECRET');

/** docs/71 Part 2: a teacher's only handle on a chat; base64url of a SHA-256 MAC is 43 chars. */
export const threadRef = (secret: string, phone: string): string =>
  `t_${createHmac('sha256', secret).update(phone).digest('base64url')}`;

/** TEACHER_THREAD_REF_SECRET, null when unset (the teacher WhatsApp inbox then answers 503). */
@Injectable()
export class ThreadRefs {
  constructor(@Inject(THREAD_REF_SECRET) private readonly secret: string | null) {}

  ready(): boolean {
    return this.secret !== null;
  }

  ref(phone: string): string {
    if (this.secret === null) throw httpError(503, 'thread_ref_secret_missing');
    return threadRef(this.secret, phone);
  }

  /** A fingerprint of the secret (a ref of no phone): a rotation moves the teacher sync key. */
  mark(): string | null {
    return this.secret === null ? null : threadRef(this.secret, 'sync-scope').slice(2, 10);
  }

  /** Built per request from the scope (tens of phones), so a ref never outlives the scope. */
  keys(phones: Iterable<string>): ThreadKeys {
    const byRef = new Map([...phones].map((phone) => [this.ref(phone), phone]));
    return { phone: (ref) => byRef.get(ref) ?? null, ref: (phone) => this.ref(phone) };
  }
}

export const threadRefsProviders: Provider[] = [
  { provide: THREAD_REF_SECRET, useFactory: () => loadEnv().TEACHER_THREAD_REF_SECRET ?? null },
  ThreadRefs,
];
