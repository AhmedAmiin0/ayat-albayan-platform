import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { DbMarketingAllowed } from '@/modules/messaging/messaging-jobs/opt-outs/marketing-allowed.db.adapter';
import { OptOutsRepo } from '@/modules/messaging/messaging-jobs/opt-outs/opt-outs.repo';

const A = { channel: 'whatsapp', externalId: '+966500071001' } as const;
const B = { channel: 'whatsapp', externalId: '+966500071002' } as const;
const IG = { channel: 'instagram', externalId: '+966500071002' } as const;

const open = (externalId: string, channel = 'whatsapp') => ({
  channel,
  external_id: externalId,
  source: 'word',
  created_at: '2026-12-01T10:00:00.000Z',
});

function allowedWith(result: { data?: unknown; error?: { message: string } }) {
  const fake = fakeDb({ message_opt_outs: [result] });
  return { port: new DbMarketingAllowed(new OptOutsRepo(fake.db)), fake };
}

describe('marketingAllowed', () => {
  it('allows when no address has an open stop', async () => {
    const { port } = allowedWith({ data: [] });
    await expect(port.allowed({ addresses: [A, B] })).resolves.toBe(true);
  });

  it('refuses when ANY address has an open stop', async () => {
    const { port } = allowedWith({ data: [open(B.externalId)] });
    await expect(port.allowed({ addresses: [A, B] })).resolves.toBe(false);
  });

  it('a stop on another channel of the same id does not count', async () => {
    const { port } = allowedWith({ data: [open(IG.externalId, 'instagram')] });
    await expect(port.allowed({ addresses: [A, B] })).resolves.toBe(true);
  });

  it('an unreadable answer counts as not allowed', async () => {
    const { port } = allowedWith({ error: { message: 'down' } });
    await expect(port.allowed({ addresses: [A] })).resolves.toBe(false);
  });

  it('reads every address in ONE query, open stops only', async () => {
    const { port, fake } = allowedWith({ data: [] });
    await port.allowed({ addresses: [A, B, IG] });
    expect(fake.trips).toEqual(['message_opt_outs']);
    const ins = fake.calls.filter((c) => c.method === 'in').map((c) => c.args);
    expect(ins).toEqual([
      ['channel', ['whatsapp', 'instagram']],
      ['external_id', [A.externalId, B.externalId]],
    ]);
    expect(fake.argsOf('message_opt_outs', 'is')).toEqual(['ended_at', null]);
  });

  it('no address: nothing to ask, nothing read', async () => {
    const { port, fake } = allowedWith({ data: [] });
    await expect(port.allowed({ addresses: [] })).resolves.toBe(true);
    expect(fake.trips).toEqual([]);
  });
});
