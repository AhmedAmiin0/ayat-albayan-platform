import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AgoraRoomController } from '@/modules/teaching/classroom/agora/room/agora-room.controller';
import { AgoraRoomService } from '@/modules/teaching/classroom/agora/room/agora-room.service';

const BASE = '/public/classroom/agora';

describe('the seat routes over HTTP (public, the pass in the body)', () => {
  let app: NestFastifyApplication;
  const service = {
    people: vi.fn().mockResolvedValue({ people: [] }),
    token: vi.fn().mockResolvedValue({ token: 't' }),
    screen: vi.fn().mockResolvedValue({ token: 's', uid: 2001 }),
  };
  beforeAll(async () => {
    const mod = await Test.createTestingModule({ controllers: [AgoraRoomController] })
      .useMocker((token) => (token === AgoraRoomService ? service : undefined))
      .compile();
    app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });
  afterAll(() => app.close());
  const post = (path: string, payload: object) =>
    app.inject({ method: 'POST', url: `${BASE}/${path}`, payload });

  it('answers 200 and hands on the pass and the caller’s address', async () => {
    const answers = [
      await post('people', { pass: 'p' }),
      await post('token', { pass: 'p' }),
      await post('screen', { pass: 'p', kind: 'screen' }),
    ];
    expect(answers.map((r) => r.statusCode)).toEqual([200, 200, 200]);
    const ip = expect.any(String);
    expect(service.people).toHaveBeenCalledWith({ pass: 'p', ip }, expect.any(Date));
    expect(service.token).toHaveBeenCalledWith({ pass: 'p', ip }, expect.any(Date));
    const screen = { pass: 'p', kind: 'screen', ip };
    expect(service.screen).toHaveBeenCalledWith(screen, expect.any(Date));
  });

  it('400 without a pass, for a pass of any size we never made, or an unknown kind', async () => {
    const odd = [
      await post('people', {}),
      await post('token', { pass: 'x'.repeat(2001) }),
      await post('screen', { pass: 'p', kind: 'camera' }),
    ];
    expect(odd.map((r) => r.statusCode)).toEqual([400, 400, 400]);
  });
});
