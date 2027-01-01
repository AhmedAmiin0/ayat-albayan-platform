import { describe, expect, it } from 'vitest';
import { CONFIG, decode } from '@/modules/teaching/classroom/classroom.fakes';
import { LivekitApi } from '@/modules/teaching/classroom/livekit/livekit-api';
import { roomsAnswer } from '@/modules/teaching/classroom/livekit/livekit-twirp';
import { sentHeader, twirpAnswer } from '@/modules/teaching/classroom/livekit/tests/livekit.fakes';
import { http } from '@/modules/teaching/classroom/moderation/moderation.fakes';
import { CLOUD, CLOUD_HOST, LOCAL_HOST, repoFake, ROOM, serversOf } from './room-servers.fakes';

const LIST = { method: 'livekit.RoomService/ListRooms', body: {}, grant: { roomList: true } };
const hostsOf = (h: ReturnType<typeof http>) => h.mock.calls.map(([url]) => new URL(url).host);
const apiFor = (server: 'cloud' | 'local' | null, h: ReturnType<typeof http>) =>
  new LivekitApi(CONFIG, h, serversOf({ repo: repoFake({ server }) }).pins);

describe('LivekitApi over two servers', () => {
  it('a call about a cloud room goes there, signed with the cloud key', async () => {
    const h = http();
    await apiFor('cloud', h).removeParticipant({ room: ROOM, identity: 'guest-1' });
    await apiFor('cloud', h).deleteRoom(ROOM);
    expect(hostsOf(h)).toEqual(['academy.livekit.cloud', 'academy.livekit.cloud']);
    const auth = sentHeader(h.mock.calls[0]?.[1], 'authorization').replace('Bearer ', '');
    expect(decode(auth).iss).toBe(CLOUD.apiKey);
  });

  it('a local room, or one never opened, stays with our server', async () => {
    const h = http();
    await apiFor('local', h).createRoom(ROOM);
    await apiFor(null, h).createRoom(ROOM);
    expect(hostsOf(h)).toEqual(['livekit.example.test', 'livekit.example.test']);
  });

  it('callEach asks both servers', async () => {
    const h = http({ body: { rooms: [{ name: ROOM }] } });
    expect(await apiFor(null, h).callEach(LIST, roomsAnswer)).toHaveLength(2);
    expect(hostsOf(h)).toEqual(['livekit.example.test', 'academy.livekit.cloud']);
  });

  it('callEach: one server down leaves the other one answering', async () => {
    const h = http();
    const answerOf = (host: string) => ({ rooms: [{ name: host, num_participants: 0 }] });
    for (const [down, up] of [
      [CLOUD_HOST, LOCAL_HOST],
      [LOCAL_HOST, CLOUD_HOST],
    ] as const) {
      h.mockImplementation(async (url) => {
        const { host } = new URL(url);
        return twirpAnswer(host === down ? 500 : 200, answerOf(host));
      });
      expect(await apiFor(null, h).callEach(LIST, roomsAnswer)).toEqual([answerOf(up)]);
    }
  });

  it('callEach: no server answering throws', async () => {
    const h = http();
    h.mockImplementation(async () => twirpAnswer(500, {}));
    await expect(apiFor(null, h).callEach(LIST, roomsAnswer)).rejects.toThrow('livekit 500');
  });

  it("without the Cloud keys: no read of the room's server and only our server is called", async () => {
    const h = http({ body: { rooms: [] } });
    const repo = repoFake({ server: 'cloud' });
    const api = new LivekitApi(CONFIG, h, serversOf({ repo, cloud: null }).pins);
    await api.removeParticipant({ room: ROOM, identity: 'guest-1' });
    await api.deleteRoom(ROOM);
    expect(await api.callEach(LIST, roomsAnswer)).toHaveLength(1);
    expect(hostsOf(h)).toEqual([
      'livekit.example.test',
      'livekit.example.test',
      'livekit.example.test',
    ]);
    expect(repo.serverOf).not.toHaveBeenCalled();
    expect(repo.state).not.toHaveBeenCalled();
  });
});
