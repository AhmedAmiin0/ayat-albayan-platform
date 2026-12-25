import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AGORA_CONFIG } from '@/modules/teaching/classroom/agora/agora.config';
import { AGORA } from '@/modules/teaching/classroom/agora/agora.fakes';
import {
  AgoraNotices,
  AgoraWebhookController,
  AgoraWebhookService,
} from '@/modules/teaching/classroom/agora/notices';
import { posted, signatureOf } from './agora-notices.fakes';

describe('POST /agora/webhook (public, signed by Agora)', () => {
  let app: NestFastifyApplication;
  let config: typeof AGORA | null = AGORA;
  const notices = { take: vi.fn() };
  const parts = new Map<unknown, unknown>([
    [AGORA_CONFIG, () => config],
    [AgoraNotices, notices],
  ]);

  beforeAll(async () => {
    const mod = await Test.createTestingModule({
      controllers: [AgoraWebhookController],
      providers: [AgoraWebhookService],
    })
      .useMocker((token) => parts.get(token))
      .compile();
    const options = { rawBody: true };
    app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter(), options);
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });
  beforeEach(() => {
    config = AGORA;
    notices.take.mockReset().mockResolvedValue(undefined);
  });
  afterAll(() => app.close());

  const post = (raw: string, signature = signatureOf(raw)) =>
    app.inject({
      method: 'POST',
      url: '/agora/webhook',
      headers: { 'content-type': 'application/json', 'agora-signature-v2': signature },
      payload: raw,
    });

  it('takes a signed notice and answers 200 in JSON, as Agora asks', async () => {
    // Agora's own spacing: the signature is of the bytes, not of what they parse to.
    const res = await post(JSON.stringify(posted(103), null, 3));
    expect([res.statusCode, res.json()]).toEqual([200, { received: true }]);
    const notice = expect.objectContaining({ kind: 'joined', uid: 1001 });
    expect(notices.take).toHaveBeenCalledWith(notice, expect.any(Date));
  });

  it('401, and nothing is taken, for another signature, none, or without the keys', async () => {
    const raw = JSON.stringify(posted(103));
    const headers = { 'content-type': 'application/json' };
    const unsigned = { method: 'POST', url: '/agora/webhook', headers, payload: raw } as const;
    const bad = [await post(raw, signatureOf(`${raw} `)), await app.inject(unsigned)];
    config = null;
    bad.push(await post(raw));
    expect(bad.map((r) => r.statusCode)).toEqual([401, 401, 401]);
    expect(notices.take).not.toHaveBeenCalled();
  });

  it('5xx when the notice could not be stored: Agora sends it again', async () => {
    notices.take.mockRejectedValue(new Error('db down'));
    expect((await post(JSON.stringify(posted(104)))).statusCode).toBe(500);
  });

  it('the console’s test call and an event we do not use get their 200', async () => {
    const test = { channelName: 'test_webhook', uid: 12_121_212 };
    const answers = [
      await post(JSON.stringify(posted(103, test))),
      await post(JSON.stringify(posted(101, test))),
    ];
    expect(answers.map((r) => r.statusCode)).toEqual([200, 200]);
    expect(notices.take).toHaveBeenCalledOnce();
  });
});
