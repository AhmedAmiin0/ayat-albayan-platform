import { describe, expect, it, vi } from 'vitest';
import { callWith } from '../../../../core/http';
import { lessonJoinCalls } from '..';

const ID = '00000000-0000-4000-8000-000000000001';
const STUDENT = '00000000-0000-4000-8000-000000000002';
const EXPIRES = '2026-11-27T12:00:00.000Z';

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('lessonJoinCalls (R-LES-01)', () => {
  it('joins the lesson room and refuses an answer with an unknown role', async () => {
    const join = { url: 'wss://x', token: 't', room: 'r', role: 'admin' };
    const { client, request } = clientAnswering(join);
    await expect(lessonJoinCalls(client).join(ID)).resolves.toEqual(join);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', path: `/lessons/${ID}/room/join` }),
    );
    const bad = clientAnswering({ ...join, role: 'boss' });
    await expect(lessonJoinCalls(bad.client).join(ID)).rejects.toThrow();
  });

  it('sends the family link to one student of the lesson', async () => {
    const sent = { expires_at: EXPIRES, replayed: true, message_status: 'queued' };
    const { client, request } = clientAnswering(sent);
    const calls = lessonJoinCalls(client);
    await expect(calls.sendLink({ lessonId: ID, studentId: STUDENT })).resolves.toEqual(sent);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'POST',
        path: `/lessons/${ID}/join-link`,
        body: {
          studentId: STUDENT,
        },
      }),
    );
  });

  it('copies the link url and refuses an answer without its expiry', async () => {
    const link = { url: 'https://example.test/join/abc', expires_at: EXPIRES };
    const { client, request } = clientAnswering(link);
    await expect(lessonJoinCalls(client).linkUrl(ID)).resolves.toEqual(link);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', path: `/lessons/${ID}/join-link/url` }),
    );
    const bad = clientAnswering({ url: link.url });
    await expect(lessonJoinCalls(bad.client).linkUrl(ID)).rejects.toThrow();
  });

  it('finds the lesson behind a family link, the token encoded in the path', async () => {
    const { client, request } = clientAnswering({ lessonId: ID });
    await expect(lessonJoinCalls(client).staffLessonOf('a/b')).resolves.toEqual({ lessonId: ID });
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ path: '/join-links/a%2Fb/lesson' }),
    );
  });
});
