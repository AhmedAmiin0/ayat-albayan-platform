import { lessonRoomName } from '@ab/schedule';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LESSON_ID, OPEN, queries } from '@/modules/teaching/classroom/classroom.fakes';
import { GUEST_TOKEN_TTL_S } from '@/modules/teaching/classroom/join/room-admission';
import {
  admissionOf,
  moderation,
  recorder,
} from '@/modules/teaching/classroom/moderation/moderation.fakes';

// A lesson whose room is on Agora (docs/82 §2): the answer keeps its shape and gains `agora`.

let mod: ReturnType<typeof moderation>;
let rec: ReturnType<typeof recorder>;
const servers = { admit: vi.fn(async () => ({ on: 'agora' as const })) };
const seats = {
  take: vi.fn(async ({ identity }: { identity: string }) => ({
    agora: { app_id: 'app-1', uid: 1001, identity, pass: 'pass-1' },
    token: 'agora-token',
  })),
};
const admission = () => admissionOf({ q: queries(), mod, rec, servers, seats });
const phone = {
  lessonId: LESSON_ID,
  role: 'guest' as const,
  name: 'سهيلة',
  ttlSeconds: 3600,
  principal: { joinLinkId: 'l1' },
};
const guest = { ...phone, engines: ['agora'] as const };

beforeEach(() => {
  vi.clearAllMocks();
  mod = moderation();
  rec = recorder();
});

describe('RoomAdmission.admit on Agora', () => {
  it('answers no URL, the token and the seat, and says that nothing is recorded', async () => {
    const r = await admission().admit(guest, OPEN);
    const room = lessonRoomName(LESSON_ID);
    expect(r).toMatchObject({ url: '', token: 'agora-token', room, role: 'guest' });
    expect(r.agora).toMatchObject({ app_id: 'app-1', uid: 1001, pass: 'pass-1' });
    expect(r.recording).toBe('off');
    expect(rec.startFor).not.toHaveBeenCalled();
  });

  it('passes what the client can run, and caps a guest as on LiveKit', async () => {
    await admission().admit(guest, OPEN);
    const asked = expect.objectContaining({ engines: ['agora'] }) as unknown;
    expect(servers.admit).toHaveBeenCalledWith(asked, OPEN);
    const capped = expect.objectContaining({ ttlSeconds: GUEST_TOKEN_TTL_S }) as unknown;
    expect(seats.take).toHaveBeenCalledWith(capped, OPEN);
  });

  it('a join that names no engine is one that runs LiveKit only', async () => {
    await admission().admit(phone, OPEN);
    const asked = expect.objectContaining({ engines: [] }) as unknown;
    expect(servers.admit).toHaveBeenCalledWith(asked, OPEN);
  });

  it('writes the participant under the identity of the seat: a removal finds them by it', async () => {
    const r = await admission().admit(guest, OPEN);
    expect(r.agora?.identity).toMatch(/^guest-[0-9a-f]{12}$/);
    const row = { lesson_id: LESSON_ID, identity: r.agora?.identity, join_link_id: 'l1' };
    expect(mod.addParticipant).toHaveBeenCalledWith(expect.objectContaining(row));
  });

  it('a removed person gets no seat', async () => {
    mod.isBlocked.mockResolvedValue(true);
    await expect(admission().admit(guest, OPEN)).rejects.toMatchObject({ status: 403 });
    expect(servers.admit).not.toHaveBeenCalled();
    expect(seats.take).not.toHaveBeenCalled();
  });
});
