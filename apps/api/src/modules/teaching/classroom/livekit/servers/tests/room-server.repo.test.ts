import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { RoomServerRepo } from '@/modules/teaching/classroom/livekit/servers';
import { ROOM, stateOf } from './room-servers.fakes';

const AT = '2026-12-20T15:30:00.000Z';

describe('RoomServerRepo: the server of a room', () => {
  it('the first join wins: the stored server is answered, not the one asked for', async () => {
    const { db, argsOf } = fakeDb({
      room_servers: [{ data: null }, { data: { server: 'local' } }],
    });
    await expect(new RoomServerRepo(db).pin(ROOM, 'cloud')).resolves.toBe('local');
    expect(argsOf('room_servers', 'upsert')).toEqual([
      { room: ROOM, server: 'cloud' },
      { onConflict: 'room', ignoreDuplicates: true },
    ]);
  });

  it('a move changes that room only', async () => {
    const { db, argsOf } = fakeDb({ room_servers: [{ data: null }] });
    await new RoomServerRepo(db).moveToLocal(ROOM);
    expect(argsOf('room_servers', 'update')).toEqual([{ server: 'local' }]);
    expect(argsOf('room_servers', 'eq')).toEqual(['room', ROOM]);
  });

  it('a token to LiveKit Cloud is noted for that person and room', async () => {
    const { db, argsOf } = fakeDb({ livekit_cloud_tokens: [{ data: null }] });
    await new RoomServerRepo(db).tokenGiven({ room: ROOM, person: 'p1' });
    expect(argsOf('livekit_cloud_tokens', 'insert')).toEqual([{ room: ROOM, person: 'p1' }]);
  });

  it('the state is read for the room and the person asking', async () => {
    const state = stateOf({ server: 'cloud', tried: true });
    const { db, argsOf } = fakeDb({ 'rpc:room_server_state': [{ data: state }] });
    const read = new RoomServerRepo(db).state({ room: ROOM, person: 'p1' });
    await expect(read).resolves.toEqual(state);
    const asked = [{ p_room: ROOM, p_person: 'p1' }];
    expect(argsOf('rpc:room_server_state', 'rpc')).toEqual(asked);
  });
});

describe('RoomServerRepo: the stays on LiveKit Cloud', () => {
  const sessions = () => fakeDb({ livekit_cloud_sessions: [{ data: null }] });

  it('a stay is written once, whatever LiveKit sends again', async () => {
    const { db, argsOf } = sessions();
    await new RoomServerRepo(db).opened({ sid: 'PA_1', room: ROOM, joinedAt: AT });
    expect(argsOf('livekit_cloud_sessions', 'upsert')).toEqual([
      { sid: 'PA_1', room: ROOM, joined_at: AT },
      { onConflict: 'sid', ignoreDuplicates: true },
    ]);
  });

  it('a leave closes that stay unless it is closed', async () => {
    const { db, argsOf } = sessions();
    await new RoomServerRepo(db).closed('PA_1', AT);
    expect(argsOf('livekit_cloud_sessions', 'update')).toEqual([{ left_at: AT }]);
    expect(argsOf('livekit_cloud_sessions', 'eq')).toEqual(['sid', 'PA_1']);
    expect(argsOf('livekit_cloud_sessions', 'is')).toEqual(['left_at', null]);
  });

  it('a finished room closes its open stays, never one that began after it', async () => {
    const { db, argsOf } = sessions();
    await new RoomServerRepo(db).closeRoom(ROOM, AT);
    expect(argsOf('livekit_cloud_sessions', 'eq')).toEqual(['room', ROOM]);
    expect(argsOf('livekit_cloud_sessions', 'is')).toEqual(['left_at', null]);
    expect(argsOf('livekit_cloud_sessions', 'lte')).toEqual(['joined_at', AT]);
  });
});
