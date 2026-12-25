import { agoraRoomRoutes } from '@ab/schedule';
import { Global, Module } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DB } from '@/common/db/db.module';
import { fakeDb } from '@/common/db/testing/fake-db';
import { AGORA_CONFIG, AGORA_PROVIDERS, AgoraSeats } from '@/modules/teaching/classroom/agora';
import { AGORA, LESSON_ROOM, NOW, seat } from '@/modules/teaching/classroom/agora/agora.fakes';
import { AgoraModule } from '@/modules/teaching/classroom/agora/agora.module';
import { ClassroomSharedModule } from '@/modules/teaching/classroom/classroom-shared.module';
import { LESSON } from '@/modules/teaching/classroom/classroom.fakes';
import { ClassroomRepo } from '@/modules/teaching/classroom/classroom.repo';
import { InternalMeetingsRepo } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.repo';
import { LiveRoomModule } from '@/modules/teaching/classroom/live';
import { RoomPresenceService } from '@/modules/teaching/classroom/live/room-presence.service';
import { ModerationRepo } from '@/modules/teaching/classroom/moderation/moderation.repo';

const lessons = { lesson: vi.fn().mockResolvedValue(LESSON) };
const moderation = { participant: vi.fn().mockResolvedValue(null) };
const presence = { record: vi.fn() };

/** What AgoraModule needs ClassroomSharedModule and LiveRoomModule to export. */
const shared = [
  { provide: ClassroomRepo, useValue: lessons },
  { provide: InternalMeetingsRepo, useValue: {} },
  { provide: ModerationRepo, useValue: moderation },
];
@Module({ providers: [...AGORA_PROVIDERS, ...shared], exports: [...AGORA_PROVIDERS, ...shared] })
class SharedParts {}

const live = { provide: RoomPresenceService, useValue: presence };
@Module({ providers: [live], exports: [live] })
class LiveParts {}

describe('AgoraModule, wired by Nest', () => {
  let app: NestFastifyApplication;
  afterEach(() => app.close());

  async function boot(tables: Parameters<typeof fakeDb>[0]) {
    const { db } = fakeDb(tables);
    @Global()
    @Module({ providers: [{ provide: DB, useValue: db }], exports: [DB] })
    class FakeDbModule {}
    const mod = await Test.createTestingModule({ imports: [FakeDbModule, AgoraModule] })
      .overrideModule(ClassroomSharedModule)
      .useModule(SharedParts)
      .overrideModule(LiveRoomModule)
      .useModule(LiveParts)
      .overrideProvider(AGORA_CONFIG)
      .useValue(AGORA)
      .compile();
    const options = { rawBody: true, logger: false } as const;
    app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter(), options);
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
    return mod;
  }

  it('the pass of a join opens the seat routes', async () => {
    const mod = await boot({
      agora_seats: [{}, { data: seat() }, { data: [seat()] }],
      room_servers: [{ data: { server: 'agora' } }],
    });
    const person = {
      room: LESSON_ROOM,
      role: 'guest',
      name: 'سهيلة',
      identity: 'guest-1',
    } as const;
    const { agora } = await mod.get(AgoraSeats, { strict: false }).take(person, new Date());
    const { path } = agoraRoomRoutes.people;
    const res = await app.inject({ method: 'POST', url: path, payload: { pass: agora.pass } });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ people: [{ uid: 1001, name: 'سهيلة', role: 'guest' }] });
    expect(res.body).not.toContain('removed_at');
  });

  it('an unsigned notification is refused', async () => {
    await boot({});
    const payload = { noticeId: 'n', productId: 1, eventType: 103, ts: NOW.getTime() };
    const res = await app.inject({ method: 'POST', url: '/agora/webhook', payload });
    expect(res.statusCode).toBe(401);
    expect(presence.record).not.toHaveBeenCalled();
  });
});
