import { ApiError } from '@ab/client-core';
import { describe, expect, it, vi } from 'vitest';
import type { RoomStatus } from '@ab/web-kit/classroom/room/components/room-types';
import { createLife } from '@ab/web-kit/classroom/room/agora/life';

const MOVED = new ApiError(409, { code: 'room_moved' });
const settle = () => new Promise((done) => setTimeout(done, 0));

function open(ask: () => Promise<unknown> = () => Promise.resolve('token')) {
  const seen: RoomStatus[] = [];
  const over = vi.fn();
  const life = createLife({ ask, over, changed: () => void seen.push(life.status()) });
  return { life, seen, over };
}

describe('where an Agora call stands', () => {
  it('follows the connection once the join is through', () => {
    const { life, seen } = open();
    life.turned('CONNECTED');
    life.turned('DISCONNECTED', 'NETWORK_ERROR');
    expect(seen).toEqual([]);
    life.connected();
    life.turned('RECONNECTING');
    life.turned('CONNECTED');
    expect(seen).toEqual(['connected', 'reconnecting', 'connected']);
  });

  it('shows «reconnecting» while it asks why the call dropped, then the end', async () => {
    const { life, seen, over } = open(() => Promise.reject(MOVED));
    life.connected();
    life.turned('DISCONNECTED', 'CHANNEL_BANNED');
    await settle();
    expect(seen).toEqual(['connected', 'reconnecting', 'moved']);
    expect(over).toHaveBeenCalledOnce();
  });

  it('stays over: leaving a room that moved does not make it a plain end', async () => {
    const { life, over } = open(() => Promise.reject(MOVED));
    life.connected();
    expect(life.refused(MOVED)).toBe(true);
    life.left();
    life.connected();
    life.turned('DISCONNECTED', 'LEAVE');
    await settle();
    expect([life.status(), life.isOver()]).toEqual(['moved', true]);
    expect(over).toHaveBeenCalledOnce();
  });

  it('goes on when the api refuses something that is not the room', () => {
    const { life } = open();
    life.connected();
    expect(life.refused(new ApiError(403, { code: 'share_not_allowed' }))).toBe(false);
    expect(life.status()).toBe('connected');
  });

  it('ends when our pass is no good any more: no name and no token would come again', () => {
    const { life } = open();
    life.connected();
    expect(life.refused(new ApiError(401, { code: 'pass_invalid' }))).toBe(true);
    expect(life.status()).toBe('expired');
  });

  it('explains a failed join when the api knows why', async () => {
    const moved = open(() => Promise.reject(MOVED));
    expect(await moved.life.explain()).toBe(true);
    expect(moved.life.status()).toBe('moved');
    const unknown = open();
    expect(await unknown.life.explain()).toBe(false);
    expect(unknown.life.status()).toBe('connecting');
  });
});
