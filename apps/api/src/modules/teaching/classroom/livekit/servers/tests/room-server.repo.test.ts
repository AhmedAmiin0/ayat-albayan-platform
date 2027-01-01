import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { RoomServerRepo } from '@/modules/teaching/classroom/livekit/servers';
import { ROOM } from './room-servers.fakes';

const AT = '2026-12-20T15:30:00.000Z';
const SESSIONS = 'livekit_cloud_sessions';

describe('RoomServerRepo', () => {
  it('pin stores the server twice: where the room is, and where it first opened', async () => {
    const { db, trips, argsOf } = fakeDb({ room_servers: [{}, { data: { server: 'cloud' } }] });
    expect(await new RoomServerRepo(db).pin(ROOM, 'cloud')).toBe('cloud');
    const [row, once] = argsOf('room_servers', 'upsert') ?? [];
    expect(row).toEqual({ room: ROOM, server: 'cloud', opened_on: 'cloud' });
    expect(once).toEqual({ onConflict: 'room', ignoreDuplicates: true });
    expect(trips).toEqual(['room_servers', 'room_servers']);
  });

  it('state asks the database for one room and refuses an answer of another shape', async () => {
    const row = { server: null, pinned_at: null, used_minutes: 12, unheard: false };
    const answers = [{ data: row }, { data: { ...row, server: 'mars' } }];
    const { db, argsOf } = fakeDb({ 'rpc:room_server_state': answers });
    const repo = new RoomServerRepo(db);
    expect(await repo.state(ROOM)).toEqual(row);
    expect(argsOf('rpc:room_server_state', 'rpc')).toEqual([{ p_room: ROOM }]);
    await expect(repo.state(ROOM)).rejects.toThrow();
  });

  it('serverOf is null for a room never opened', async () => {
    const { db } = fakeDb({ room_servers: [{ data: null }] });
    expect(await new RoomServerRepo(db).serverOf(ROOM)).toBeNull();
  });

  it('pin keeps the chosen server when the stored row is not read back', async () => {
    const { db } = fakeDb({ room_servers: [{}, { data: null }] });
    expect(await new RoomServerRepo(db).pin(ROOM, 'cloud')).toBe('cloud');
  });

  it('pin answers the stored server when another join pinned the room first', async () => {
    const { db } = fakeDb({ room_servers: [{}, { data: { server: 'local' } }] });
    expect(await new RoomServerRepo(db).pin(ROOM, 'cloud')).toBe('local');
  });

  it('moveToLocal changes where the room is, never where it opened', async () => {
    const { db, calls } = fakeDb({ room_servers: [{}] });
    await new RoomServerRepo(db).moveToLocal(ROOM);
    expect(calls.find((c) => c.method === 'update')?.args).toEqual([{ server: 'local' }]);
    expect(calls.find((c) => c.method === 'eq')?.args).toEqual(['room', ROOM]);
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
