import type { ConversationChannel } from '@ab/catalog';
import { HttpException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { AuditService } from '@/common/audit/audit.service';
import { SINGLETON_ENTITY_ID } from '@/common/audit/singleton-entity';
import { fakeSettings } from '@/common/settings/settings.fakes';
import type { CrmSectionsRepo } from '@/modules/messaging/numbers/crm/sections/crm-sections.repo';
import { CrmSectionsService } from '@/modules/messaging/numbers/crm/sections/crm-sections.service';
import { CrmSectionsSettings } from '@/modules/messaging/numbers/crm/sections/crm-sections.settings';

// docs/77 §5: PUT /admin/crm/sections/:section writes only its own switch, audited; Instagram and
// Messenger refuse to turn on while no enabled account of their channel exists.
const ACTOR = 'p0000000-0000-4000-8000-000000000001';

function setup(opts: { connected?: ConversationChannel[]; saved?: object } = {}) {
  const settings = fakeSettings({ ...opts.saved });
  const repo = { connected: vi.fn(async () => opts.connected ?? []) };
  const audit = { record: vi.fn(async () => undefined) };
  const svc = new CrmSectionsService(
    new CrmSectionsSettings(settings),
    repo as unknown as CrmSectionsRepo,
    audit as unknown as AuditService,
  );
  return { svc, settings, audit };
}

const refusal = async (p: Promise<unknown>) => {
  const e = await p.catch((x: unknown) => x);
  return e instanceof HttpException
    ? [e.getStatus(), (e.getResponse() as { code?: string }).code]
    : e;
};

describe('CrmSectionsService.view', () => {
  it('ten sections, all off, the two channels locked with no account', async () => {
    const view = await setup().svc.view();
    expect(view.sections).toHaveLength(10);
    expect(view.sections.some((s) => s.on)).toBe(false);
    expect(view.sections.filter((s) => s.locked).map((s) => s.section)).toEqual([
      'instagram',
      'messenger',
    ]);
  });

  it('an enabled Instagram account unlocks Instagram only', async () => {
    const view = await setup({ connected: ['instagram'] }).svc.view();
    expect(view.sections.filter((s) => s.locked).map((s) => s.section)).toEqual(['messenger']);
  });
});

describe('CrmSectionsService.save', () => {
  it('writes only the section key, audits before and after, returns the fresh view', async () => {
    const { svc, settings, audit } = setup();
    await svc.save({ section: 'pipeline', on: true }, ACTOR);
    expect(settings.write).toHaveBeenCalledExactlyOnceWith({ crm_pipeline_enabled: true }, ACTOR);
    expect(audit.record).toHaveBeenCalledExactlyOnceWith({
      actorId: ACTOR,
      entity: 'settings',
      entityId: SINGLETON_ENTITY_ID,
      action: 'crm_section',
      before: { section: 'pipeline', on: false },
      after: { section: 'pipeline', on: true },
    });
  });

  it('refuses to turn on an unconnected channel: 409, nothing written or audited', async () => {
    const { svc, settings, audit } = setup({ connected: ['messenger'] });
    expect(await refusal(svc.save({ section: 'instagram', on: true }, ACTOR))).toEqual([
      409,
      'crm_channel_not_connected',
    ]);
    expect(settings.write).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('always lets a locked channel be turned off', async () => {
    const { svc, settings } = setup({ saved: { crm_messenger_enabled: true } });
    await svc.save({ section: 'messenger', on: false }, ACTOR);
    expect(settings.write).toHaveBeenCalledExactlyOnceWith({ crm_messenger_enabled: false }, ACTOR);
  });

  it('turns a connected channel on', async () => {
    const { svc, settings } = setup({ connected: ['instagram'] });
    await svc.save({ section: 'instagram', on: true }, ACTOR);
    expect(settings.write).toHaveBeenCalledExactlyOnceWith({ crm_instagram_enabled: true }, ACTOR);
  });
});
