import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { RoomServerRepo } from '@/modules/teaching/classroom/livekit/servers';
import { ROOM } from './room-servers.fakes';

const AT = '2026-12-20T15:30:00.000Z';
const SESSIONS = 'livekit_cloud_sessions';

describe('RoomServerRepo', () => {
  it('pin stores the server twice: where the room is, and where it first opened', async () => {
    const { db, trips, argsOf } = fakeDb({ room_servers: [{}, { data: { server: 'cloud' } }] });
    expect(await new RoomServerRepo(db).pin(ROOM, 'cloud', null)).toBe('cloud');
    const [row, once] = argsOf('room_servers', 'upsert') ?? [];
    expect(row).toEqual({ room: ROOM, server: 'cloud', opened_on: 'cloud', agora_app_id: null });
    expect(once).toEqual({ onConflict: 'room', ignoreDuplicates: true });
    expect(trips).toEqual(['room_servers', 'room_servers']);
  });

  it('pin answers the stored server when another join pinned the room first', async () => {
    const { db } = fakeDb({ room_servers: [{}, { data: { server: 'local' } }] });
    expect(await new RoomServerRepo(db).pin(ROOM, 'cloud', null)).toBe('local');
  });

  it('moveToLocal changes where the room is, never where it opened', async () => {
    const { db, calls } = fakeDb({ room_servers: [{}] });
    await new RoomServerRepo(db).moveToLocal(ROOM);
    expect(calls.find((c) => c.method === 'update')?.args).toEqual([{ server: 'local' }]);
    expect(calls.find((c) => c.method === 'eq')?.args).toEqual(['room', ROOM]);
  });

  it('openingOf reads where a room opened, and in which project of Agora', async () => {
    const opening = { opened_on: 'agora', agora_app_id: 'app-1' };
    const { db } = fakeDb({ room_servers: [{ data: opening }, {}] });
    expect(await new RoomServerRepo(db).openingOf(ROOM)).toEqual(opening);
    expect(await new RoomServerRepo(db).openingOf(ROOM)).toBeNull();
  });

  it('leaveAgora moves a room only off Agora, and answers what is stored', async () => {
    const { db, calls } = fakeDb({ room_servers: [{}, { data: { server: 'cloud' } }] });
    expect(await new RoomServerRepo(db).leaveAgora(ROOM, 'cloud')).toBe('cloud');
    expect(calls.slice(0, 3).map((c) => [c.method, ...c.args])).toEqual([
      ['update', { server: 'cloud', cloud_since: expect.any(String) }],
      ['eq', 'room', ROOM],
      ['eq', 'server', 'agora'],
    ]);
  });

  it('leaveAgora to our own server is no use of LiveKit Cloud', async () => {
    const { db, argsOf } = fakeDb({ room_servers: [{}, { data: { server: 'local' } }] });
    await new RoomServerRepo(db).leaveAgora(ROOM, 'local');
    expect(argsOf('room_servers', 'update')).toEqual([{ server: 'local', cloud_since: null }]);
  });

  it('leaveAgora answers the server of the join that moved it first', async () => {
    const { db } = fakeDb({ room_servers: [{}, { data: { server: 'local' } }] });
    expect(await new RoomServerRepo(db).leaveAgora(ROOM, 'cloud')).toBe('local');
  });

  it('opened writes a stay once: LiveKit may send the same join again', async () => {
    const { db, argsOf } = fakeDb({ [SESSIONS]: [{}] });
    await new RoomServerRepo(db).opened({ sid: 'PA_1', room: ROOM, joinedAt: AT });
    expect(argsOf(SESSIONS, 'upsert')).toEqual([
      { sid: 'PA_1', room: ROOM, joined_at: AT },
      { onConflict: 'sid', ignoreDuplicates: true },
    ]);
  });

  it('closed ends one open stay, never one that already ended', async () => {
    const { db, calls } = fakeDb({ [SESSIONS]: [{}] });
    await new RoomServerRepo(db).closed('PA_1', AT);
    const used = calls.map((c) => [c.method, ...c.args]);
    expect(used).toEqual([
      ['update', { left_at: AT }],
      ['eq', 'sid', 'PA_1'],
      ['is', 'left_at', null],
    ]);
  });

  it('closeRoom ends the open stays of the room that began before it finished', async () => {
    const { db, calls } = fakeDb({ [SESSIONS]: [{}] });
    await new RoomServerRepo(db).closeRoom(ROOM, AT);
    const used = calls.map((c) => [c.method, ...c.args]);
    expect(used).toEqual([
      ['update', { left_at: AT }],
      ['eq', 'room', ROOM],
      ['is', 'left_at', null],
      ['lte', 'joined_at', AT],
    ]);
  });

  it('a failed write throws, so CloudMeter can log it', async () => {
    const { db } = fakeDb({ [SESSIONS]: [{ error: { message: 'down' } }] });
    await expect(new RoomServerRepo(db).closed('PA_1', AT)).rejects.toThrow();
  });
});
