import { agoraRoomRoutes, lessonRoomName, ROOM_ENGINES_HEADER } from '@ab/schedule';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AgoraApi } from '@/modules/teaching/classroom/agora';
import { AGORA, seat } from '@/modules/teaching/classroom/agora/agora.fakes';
import { AgoraSeatsRepo } from '@/modules/teaching/classroom/agora/seats';
import { CONFIG, LESSON_ID, LINK_TOKEN, OPEN } from '@/modules/teaching/classroom/classroom.fakes';
import { repoFake } from '@/modules/teaching/classroom/livekit/servers/tests/room-servers.fakes';
import { classroomApp } from '@/modules/teaching/classroom/test-app';

const ROOM = lessonRoomName(LESSON_ID);
const FOUR_HOURS = 4 * 60 * 60;
const CAN_RUN = { [ROOM_ENGINES_HEADER]: 'agora' };

/** Read at each use, as the values an admin saves are. */
const KEYS = {
  AGORA_APP_ID: AGORA.appId,
  AGORA_APP_CERTIFICATE: AGORA.appCertificate,
  AGORA_CUSTOMER_ID: AGORA.customerId,
  AGORA_CUSTOMER_SECRET: AGORA.customerSecret,
  AGORA_WEBHOOK_SECRET: AGORA.webhookSecret,
};

/** A lesson whose room is on Agora, through every controller it meets (docs/81). */
describe('a lesson room on Agora over HTTP', () => {
  let h: Awaited<ReturnType<typeof classroomApp>>;
  let bans: ReturnType<typeof spies>;
  const spies = () => {
    const api = h.app.get(AgoraApi);
    const seats = h.app.get(AgoraSeatsRepo);
    vi.spyOn(api, 'inside').mockResolvedValue('someone');
    vi.spyOn(seats, 'insert').mockResolvedValue(true);
    vi.spyOn(seats, 'byUid').mockImplementation(async (uid) => seat({ uid, room: ROOM }));
    vi.spyOn(seats, 'inRoom').mockResolvedValue([seat({ room: ROOM })]);
    vi.spyOn(seats, 'byIdentity').mockResolvedValue(seat({ room: ROOM }));
    vi.spyOn(seats, 'remove').mockResolvedValue(undefined);
    return {
      uids: vi.spyOn(api, 'banUids').mockResolvedValue(undefined),
      channel: vi.spyOn(api, 'closeChannel').mockResolvedValue(undefined),
    };
  };
  const join = (headers: Record<string, string>) =>
    h.call({
      ...{ method: 'POST', url: `/public/join/${LINK_TOKEN}`, token: null, headers },
      body: { name: 'سهيلة' },
    });

  beforeAll(async () => {
    Object.entries(KEYS).forEach(([key, value]) => vi.stubEnv(key, value));
    h = await classroomApp();
  });
  afterAll(async () => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    await h.app.close();
  });
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(OPEN);
    h.reset();
    Object.assign(h.roomServers, repoFake({ server: 'agora' }));
    bans = spies();
  });

  it('a join answers a seat, and its pass opens the seat routes', async () => {
    const res = await join(CAN_RUN);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ url: '', recording: 'off', agora: { app_id: AGORA.appId } });
    expect(h.http).not.toHaveBeenCalled();
    const { pass } = res.json().agora;
    const { path: url } = agoraRoomRoutes.people;
    const people = await h.call({ method: 'POST', url, token: null, body: { pass } });
    expect(people.statusCode).toBe(200);
    expect(people.json()).toMatchObject({ people: [{ uid: seat().uid, role: 'guest' }] });
  });

  it('a client that cannot run Agora takes the room to LiveKit for good', async () => {
    const res = await join({});
    expect(res.json()).toMatchObject({ url: CONFIG.url });
    expect(res.json().agora).toBeUndefined();
    expect(h.roomServers.leaveAgora).toHaveBeenCalledWith(ROOM, 'local');
    expect(bans.channel).toHaveBeenCalledWith(ROOM, FOUR_HOURS);
    expect((await join(CAN_RUN)).json().agora).toBeUndefined();
  });

  it('a removal puts both numbers of the seat out', async () => {
    const url = `/lessons/${LESSON_ID}/room/participants/${seat().identity}/remove`;
    expect((await h.call({ method: 'POST', url })).statusCode).toBe(204);
    expect(bans.uids).toHaveBeenCalledWith(ROOM, [1001, 2001], FOUR_HOURS);
    expect(h.http).not.toHaveBeenCalled();
  });

  it("Agora's notifications have their address, and an unsigned one is refused", async () => {
    const body = { noticeId: 'n', productId: 1, eventType: 103, ts: OPEN.getTime() };
    const res = await h.call({ method: 'POST', url: '/agora/webhook', token: null, body });
    expect(res.statusCode).toBe(401);
  });
});
