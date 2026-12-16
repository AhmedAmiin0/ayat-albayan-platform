import type { UserRole } from '@ab/catalog';
import { QueryClient } from '@tanstack/react-query';
import { isRedirect } from '@tanstack/react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { meQuery } from '@ab/web-kit';
import { enterJoin } from '@/features/join';

const signOut = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock('@ab/web-kit/auth/sign-in/sign-in', () => ({ signOut }));

const LESSON = '22222222-2222-4222-8222-222222222222';

const withMe = (role: UserRole | null) => {
  const client = new QueryClient();
  const me = role ? { id: 'u1', email: null, role, permissions: [] } : null;
  client.setQueryData(meQuery.queryKey, me);
  return client;
};

/** Where a redirect thrown by `work` points; null when nothing was thrown. */
async function bounce(work: Promise<unknown>) {
  const error = await work.then(
    () => null,
    (e: unknown) => e,
  );
  return isRedirect(error) ? error.options : null;
}

beforeEach(() => signOut.mockClear());

describe('enterJoin: the WhatsApp join link /join/<lesson> (docs/71 Part 3)', () => {
  it('signed out → /login carrying /lesson/<id> as the way back', async () => {
    const to = await bounce(enterJoin(withMe(null), LESSON));
    expect(to).toMatchObject({ to: '/login', search: { redirect: `/lesson/${LESSON}` } });
  });

  it('a guardian or a student goes straight to the lesson page, replacing the link', async () => {
    const lesson = { to: '/lesson/$lessonId', params: { lessonId: LESSON }, replace: true };
    expect(await bounce(enterJoin(withMe('guardian'), LESSON))).toMatchObject(lesson);
    expect(await bounce(enterJoin(withMe('student'), LESSON))).toMatchObject(lesson);
  });

  it('a staff login stays (signed out by the guard) for the «wrongApp» notice', async () => {
    await expect(enterJoin(withMe('teacher'), LESSON)).resolves.toBeUndefined();
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it('a malformed lesson id goes home and reads no one', async () => {
    for (const bad of ['x', '../portal', '//evil.example', '']) {
      expect(await bounce(enterJoin(withMe('guardian'), bad))).toMatchObject({ to: '/portal' });
    }
  });
});
