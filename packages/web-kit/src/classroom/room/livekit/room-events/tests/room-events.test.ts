import type { RoomEventReport } from '@ab/schedule';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { installRoomEvents, reportRoomEvent } from '@ab/web-kit/classroom/room/livekit/room-events';

// A real token's claims are UTF-8 (an Arabic name), which btoa takes only as single bytes.
const bytes = (text: string) => String.fromCharCode(...new TextEncoder().encode(text));
const claims = (body: object) => btoa(bytes(JSON.stringify(body))).replace(/=+$/, '');
const TOKEN = `h.${claims({ sub: 'teacher-a1b2c3d4e5f6', name: 'أ. مريم' })}.sig`;
const JOIN = { room: 'lesson-9', token: TOKEN, role: 'teacher' } as const;

const flush = () => new Promise((done) => setTimeout(done, 0));

afterEach(() => installRoomEvents(() => Promise.resolve()));

describe('reportRoomEvent', () => {
  it('sends ids, the role and the browser family, never the name in the token', async () => {
    const sent: RoomEventReport[] = [];
    installRoomEvents((r) => Promise.resolve(sent.push(r)));
    reportRoomEvent(JOIN, 'auto_retry', 'timeout');
    await flush();
    expect(sent).toEqual([
      {
        event: 'auto_retry',
        room: 'lesson-9',
        identity: 'teacher-a1b2c3d4e5f6',
        role: 'teacher',
        ua: expect.any(String),
        reason: 'timeout',
      },
    ]);
    expect(JSON.stringify(sent)).not.toContain('مريم');
  });

  it('keeps only a short code of a reason and sends a null identity for an unreadable token', async () => {
    const sent: RoomEventReport[] = [];
    installRoomEvents((r) => Promise.resolve(sent.push(r)));
    const long = `Bad <thing> ${'x'.repeat(60)}`;
    reportRoomEvent({ ...JOIN, token: 'not-a-jwt' }, 'connect_failed', long);
    await flush();
    expect(sent[0]?.identity).toBeNull();
    expect(sent[0]?.reason).toBe(`Badthing${'x'.repeat(32)}`);
  });

  it('takes the identity of an Agora join from the join: its token cannot be read', async () => {
    const sent: RoomEventReport[] = [];
    installRoomEvents((r) => Promise.resolve(sent.push(r)));
    const agora = { app_id: 'app', uid: 7, identity: 'guest-0123456789ab', pass: 'pass' };
    reportRoomEvent({ ...JOIN, token: '007abc', agora }, 'auto_retry');
    await flush();
    expect(sent[0]?.identity).toBe('guest-0123456789ab');
  });

  it('never throws when sending fails', async () => {
    const send = vi.fn(() => Promise.reject(new Error('offline')));
    installRoomEvents(send);
    expect(() => reportRoomEvent(JOIN, 'audio_blocked')).not.toThrow();
    await flush();
    expect(send).toHaveBeenCalledOnce();
  });
});
