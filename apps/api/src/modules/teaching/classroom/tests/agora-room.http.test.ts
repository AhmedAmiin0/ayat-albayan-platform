import { agoraRoomRoutes, lessonRoomName, ROOM_ENGINES_HEADER } from '@ab/schedule';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AGORA, seat } from '@/modules/teaching/classroom/agora/agora.fakes';
import { AgoraSeatsRepo } from '@/modules/teaching/classroom/agora/seats';
import { CONFIG, LESSON_ID, LINK_TOKEN, OPEN } from '@/modules/teaching/classroom/classroom.fakes';
import { repoFake } from '@/modules/teaching/classroom/livekit/servers/tests/room-servers.fakes';
import { sentBody } from '@/modules/teaching/classroom/livekit/tests/livekit.fakes';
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

/** Someone is inside, and every ban is carried out. */
const agoraAnswers = async (url: string): Promise<Response> =>
  url.includes('/channel/user/')
    ? Response.json({ success: true, data: { channel_exist: true, users: [1001] } })
    : Response.json({ status: 'success' });

/** A lesson whose room is on Agora, through every controller it meets (docs/82). */
describe('a lesson room on Agora over HTTP', () => {
  let h: Awaited<ReturnType<typeof classroomApp>>;
  const seated = () => {
    const seats = h.app.get(AgoraSeatsRepo);
    vi.spyOn(seats, 'insert').mockResolvedValue(true);
    vi.spyOn(seats, 'byUid').mockImplementation(async (uid) => seat({ uid, room: ROOM }));
    vi.spyOn(seats, 'inRoom').mockResolvedValue([seat({ room: ROOM })]);
    vi.spyOn(seats, 'byIdentity').mockResolvedValue(seat({ room: ROOM }));
    vi.spyOn(seats, 'remove').mockResolvedValue([seat({ room: ROOM })]);
  };
  /** The bans Agora was asked for: whom (undefined = the whole room) and for how long. */
  const bans = () =>
    h.agoraHttp.mock.calls
      .filter(([url]) => url.endsWith('/kicking-rule'))
      .map(([, init]) => sentBody(init));
  const ban = (uid?: number) => ({
    ...{ appid: AGORA.appId, cname: ROOM, time_in_seconds: FOUR_HOURS },
    ...{ privileges: ['join_channel'], ...(uid === undefined ? {} : { uid }) },
  });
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
    h.agoraHttp.mockImplementation(agoraAnswers);
    seated();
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
    await vi.waitFor(() => expect(bans()).toEqual([ban()]));
    expect((await join(CAN_RUN)).json().agora).toBeUndefined();
  });

  it('a removal puts both numbers of the seat out', async () => {
    const url = `/lessons/${LESSON_ID}/room/participants/${seat().identity}/remove`;
    expect((await h.call({ method: 'POST', url })).statusCode).toBe(204);
    expect(bans()).toEqual([ban(1001), ban(2001)]);
    expect(h.http).not.toHaveBeenCalled();
  });

  it("Agora's notifications have their address, and an unsigned one is refused", async () => {
    const body = { noticeId: 'n', productId: 1, eventType: 103, ts: OPEN.getTime() };
    const res = await h.call({ method: 'POST', url: '/agora/webhook', token: null, body });
    expect(res.statusCode).toBe(401);
  });
});
