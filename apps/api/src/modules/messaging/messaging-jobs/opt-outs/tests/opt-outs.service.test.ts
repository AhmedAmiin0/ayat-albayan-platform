import { describe, expect, it, vi } from 'vitest';
import type { AuditService } from '@/common/audit/audit.service';
import { fakeDb } from '@/common/db/testing/fake-db';
import { OptOutsRepo } from '@/modules/messaging/messaging-jobs/opt-outs/opt-outs.repo';
import { OptOutsService } from '@/modules/messaging/messaging-jobs/opt-outs/opt-outs.service';

const PHONE = '+966500071001';
const ACTOR = '0b6c1a52-7f7e-4c0e-9d8e-1a2b3c4d5e6f';
const CONTACT = '1c7d2b63-8a8f-4d1f-ae9f-2b3c4d5e6f70';

function serviceWith(results: Parameters<typeof fakeDb>[0]) {
  const fake = fakeDb(results);
  const record = vi.fn().mockResolvedValue(undefined);
  const audit = { record } as unknown as AuditService;
  return { service: new OptOutsService(new OptOutsRepo(fake.db), audit), fake, record };
}

const target = { entity: 'contacts', entityId: CONTACT } as const;

describe('OptOutsService', () => {
  it('stop: one call opens the stops, audited with the kind of source only', async () => {
    const { service, fake, record } = serviceWith({ 'rpc:message_opt_outs_stop': [{ data: 1 }] });
    await service.stop({ ids: [PHONE], source: 'staff', byId: ACTOR, target });
    expect(fake.argsOf('rpc:message_opt_outs_stop', 'rpc')).toEqual([
      { p_channel: 'whatsapp', p_ids: [PHONE], p_source: 'staff', p_by: ACTOR },
    ]);
    expect(record).toHaveBeenCalledWith({
      actorId: ACTOR,
      entity: 'contacts',
      entityId: CONTACT,
      action: 'marketing_stopped',
      after: { source: 'staff', opened: 1 },
    });
  });

  it('allow: ends the open stops, the note goes to the audit only', async () => {
    const { service, fake, record } = serviceWith({ 'rpc:message_opt_outs_allow': [{ data: 2 }] });
    await service.allow({ ids: [PHONE], source: 'staff', byId: ACTOR, target, note: 'asked us' });
    expect(fake.argsOf('rpc:message_opt_outs_allow', 'rpc')).toEqual([
      { p_channel: 'whatsapp', p_ids: [PHONE], p_source: 'staff', p_by: ACTOR },
    ]);
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'marketing_allowed',
        after: { source: 'staff', ended: 2, note: 'asked us' },
      }),
    );
  });

  it('no phone: nothing written, nothing audited', async () => {
    const { service, fake, record } = serviceWith({});
    await service.stop({ ids: [], source: 'staff', byId: ACTOR, target });
    expect(fake.trips).toEqual([]);
    expect(record).not.toHaveBeenCalled();
  });

  it('state: stopped since the oldest open stop, with its kind of source', async () => {
    const { service } = serviceWith({
      message_opt_outs: [
        {
          data: [
            {
              channel: 'whatsapp',
              external_id: PHONE,
              source: 'staff',
              created_at: '2026-12-02T00:00:00Z',
            },
            {
              channel: 'whatsapp',
              external_id: '+966500071002',
              source: 'button',
              created_at: '2026-12-01T00:00:00Z',
            },
          ],
        },
      ],
    });
    await expect(service.state([PHONE, '+966500071002'])).resolves.toEqual({
      allowed: false,
      since: '2026-12-01T00:00:00Z',
      source: 'button',
    });
  });

  it('state: allowed with nothing open', async () => {
    const { service } = serviceWith({ message_opt_outs: [{ data: [] }] });
    await expect(service.state([PHONE])).resolves.toEqual({
      allowed: true,
      since: null,
      source: null,
    });
  });
});
