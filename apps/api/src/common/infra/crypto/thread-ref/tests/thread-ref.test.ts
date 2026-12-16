import { createHmac } from 'node:crypto';
import { THREAD_REF_RE } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { threadRef, ThreadRefs } from '@/common/infra/crypto/thread-ref';

const SECRET = 'test-thread-ref-secret-0123456789abcdef';
const PHONE = '+966501234567';
const OTHER = '+201001234567';

describe('threadRef: t_ + base64url(HMAC-SHA256(secret, e164))', () => {
  it('is 45 characters, matches the shared pattern and is the keyed hash of the phone', () => {
    const ref = threadRef(SECRET, PHONE);
    const mac = createHmac('sha256', SECRET).update(PHONE).digest('base64url');
    expect(ref).toBe(`t_${mac}`);
    expect(ref).toHaveLength(45);
    expect(THREAD_REF_RE.test(ref)).toBe(true);
  });

  it('never carries the phone or its digits, and changes with the secret and the phone', () => {
    const ref = threadRef(SECRET, PHONE);
    expect(ref).not.toContain('966501234567');
    expect(threadRef(`${SECRET}x`, PHONE)).not.toBe(ref);
    expect(threadRef(SECRET, OTHER)).not.toBe(ref);
  });
});

describe('ThreadRefs', () => {
  it('ready only with a secret; ref() refuses without one', () => {
    expect(new ThreadRefs(SECRET).ready()).toBe(true);
    expect(new ThreadRefs(null).ready()).toBe(false);
    expect(() => new ThreadRefs(null).ref(PHONE)).toThrow('thread_ref_secret_missing');
  });

  it('keys(): the scope phones by ref, any phone to its ref', () => {
    const refs = new ThreadRefs(SECRET);
    const keys = refs.keys([PHONE, OTHER]);
    expect(keys.phone(refs.ref(PHONE))).toBe(PHONE);
    expect(keys.phone(refs.ref(OTHER))).toBe(OTHER);
    expect(keys.ref('+966559999999')).toBe(refs.ref('+966559999999'));
  });

  it('keys(): a ref outside the phones, a raw phone or junk resolves to nothing', () => {
    const refs = new ThreadRefs(SECRET);
    const keys = refs.keys([PHONE]);
    expect(keys.phone(refs.ref(OTHER))).toBeNull();
    expect(keys.phone(PHONE)).toBeNull();
    expect(keys.phone('t_nope')).toBeNull();
  });
});

describe('ThreadRefs.mark(): a short fingerprint of the secret', () => {
  it('moves with the secret, carries no secret, and is null without one', () => {
    const mark = new ThreadRefs(SECRET).mark();
    expect(mark).toMatch(/^[A-Za-z0-9_-]{8}$/);
    expect(new ThreadRefs(`${SECRET}x`).mark()).not.toBe(mark);
    expect(new ThreadRefs(SECRET).mark()).toBe(mark);
    expect(new ThreadRefs(null).mark()).toBeNull();
  });
});
